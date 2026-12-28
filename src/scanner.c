#include "tree_sitter/parser.h"
#include <stdbool.h>
#include <stdint.h>

enum TokenType {
  BLOCK_COMMENT,
  RAW_STRING,
  MULTILINE_STRING,
  NEWLINE,
};

void *tree_sitter_shiki_external_scanner_create(void) { return NULL; }
void tree_sitter_shiki_external_scanner_destroy(void *payload) { (void)payload; }
unsigned tree_sitter_shiki_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}
void tree_sitter_shiki_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

static inline void advance(TSLexer *lexer) { lexer->advance(lexer, false); }
static inline void skip(TSLexer *lexer) { lexer->advance(lexer, true); }

static bool is_space(int32_t c) {
  return c == ' ' || c == '\t' || c == '\r' || c == '\n';
}

static bool scan_block_comment(TSLexer *lexer) {
  if (lexer->lookahead != '/') return false;
  advance(lexer);
  if (lexer->lookahead != '*') return false;
  advance(lexer);

  uint32_t depth = 1;
  while (depth > 0 && !lexer->eof(lexer)) {
    if (lexer->lookahead == '/') {
      advance(lexer);
      if (lexer->lookahead == '*') {
        advance(lexer);
        depth++;
      }
    } else if (lexer->lookahead == '*') {
      advance(lexer);
      if (lexer->lookahead == '/') {
        advance(lexer);
        depth--;
      }
    } else {
      advance(lexer);
    }
  }
  if (depth != 0) return false;
  lexer->result_symbol = BLOCK_COMMENT;
  return true;
}

static bool scan_raw_string(TSLexer *lexer) {
  if (lexer->lookahead != 'r') return false;
  advance(lexer);

  uint32_t hashes = 0;
  while (lexer->lookahead == '#') {
    advance(lexer);
    hashes++;
  }
  if (lexer->lookahead != '"') return false;
  advance(lexer);

  // Check for triple-quoted raw string: r"""...""" or r#"""..."""#
  bool triple = false;
  if (lexer->lookahead == '"') {
    advance(lexer);
    if (lexer->lookahead == '"') {
      advance(lexer);
      triple = true;
    } else {
      // Matched r"" (or r#""#) empty single-quoted raw string if hashes match
      uint32_t close_hashes = 0;
      while (close_hashes < hashes && lexer->lookahead == '#') {
        advance(lexer);
        close_hashes++;
      }
      if (close_hashes == hashes) {
        lexer->result_symbol = RAW_STRING;
        return true;
      }
      // Otherwise continue scanning single-quoted raw string (the second '"' was content)
    }
  }

  while (!lexer->eof(lexer)) {
    if (lexer->lookahead == '"') {
      advance(lexer);
      if (triple) {
        if (lexer->lookahead != '"') continue;
        advance(lexer);
        if (lexer->lookahead != '"') continue;
        advance(lexer);
      }
      uint32_t close_hashes = 0;
      while (close_hashes < hashes && lexer->lookahead == '#') {
        advance(lexer);
        close_hashes++;
      }
      if (close_hashes == hashes) {
        lexer->result_symbol = RAW_STRING;
        return true;
      }
    } else {
      advance(lexer);
    }
  }
  return false;
}

static bool scan_multiline_string(TSLexer *lexer) {
  if (lexer->lookahead != '"') return false;
  advance(lexer);
  if (lexer->lookahead != '"') return false;
  advance(lexer);
  if (lexer->lookahead != '"') return false;
  advance(lexer);

  while (!lexer->eof(lexer)) {
    if (lexer->lookahead == '\\') {
      advance(lexer);
      if (!lexer->eof(lexer)) advance(lexer);
    } else if (lexer->lookahead == '"') {
      advance(lexer);
      if (lexer->lookahead == '"') {
        advance(lexer);
        if (lexer->lookahead == '"') {
          advance(lexer);
          lexer->result_symbol = MULTILINE_STRING;
          return true;
        }
      }
    } else {
      advance(lexer);
    }
  }
  return false;
}

bool tree_sitter_shiki_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  (void)payload;

  bool newline = false;
  while (is_space(lexer->lookahead)) {
    if (lexer->lookahead == '\n' || lexer->lookahead == '\r') newline = true;
    skip(lexer);
  }

  // A line break ends a statement or match arm. Only report it where the next
  // line could otherwise be read as a continuation: a call, an index, a binary
  // minus, a range or an implicit `.Variant`.
  if (newline && valid_symbols[NEWLINE]) {
    lexer->mark_end(lexer);
    while (lexer->lookahead == '/') {
      advance(lexer);
      if (lexer->lookahead == '*') {
        // A block comment comes first; the scan after it sees the next break.
        if (!valid_symbols[BLOCK_COMMENT]) return false;
        advance(lexer);
        uint32_t depth = 1;
        while (depth > 0 && !lexer->eof(lexer)) {
          int32_t c = lexer->lookahead;
          advance(lexer);
          if (c == '/' && lexer->lookahead == '*') {
            advance(lexer);
            depth++;
          } else if (c == '*' && lexer->lookahead == '/') {
            advance(lexer);
            depth--;
          }
        }
        if (depth != 0) return false;
        lexer->mark_end(lexer);
        lexer->result_symbol = BLOCK_COMMENT;
        return true;
      }
      if (lexer->lookahead != '/') return false;
      while (!lexer->eof(lexer) && lexer->lookahead != '\n') advance(lexer);
      while (is_space(lexer->lookahead)) advance(lexer);
    }
    bool ends = false;
    if (lexer->lookahead == '(' || lexer->lookahead == '[') {
      ends = true;
    } else if (lexer->lookahead == '-') {
      advance(lexer);
      ends = lexer->lookahead != '>' && lexer->lookahead != '=';
    } else if (lexer->lookahead == '.') {
      advance(lexer);
      ends = lexer->lookahead == '.' || (lexer->lookahead >= 'A' && lexer->lookahead <= 'Z');
    }
    if (!ends) return false;
    lexer->result_symbol = NEWLINE;
    return true;
  }

  if (valid_symbols[BLOCK_COMMENT] && lexer->lookahead == '/') {
    return scan_block_comment(lexer);
  }
  if (valid_symbols[RAW_STRING] && lexer->lookahead == 'r') {
    return scan_raw_string(lexer);
  }
  if (valid_symbols[MULTILINE_STRING] && lexer->lookahead == '"') {
    return scan_multiline_string(lexer);
  }
  return false;
}
