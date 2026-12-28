; Comments
(line_comment) @comment
(block_comment) @comment

; Literals
(string_literal) @string
(multiline_string_literal) @string
(raw_string_literal) @string
(escape_sequence) @string.escape
(char_literal) @character
(format_string) @string
(format_specifier) @string.special
(integer_literal) @number
(float_literal) @number.float
(boolean_literal) @boolean

; String interpolation
(string_interpolation
  "${" @punctuation.special
  "}" @punctuation.special)

(format_interpolation
  "{" @punctuation.special
  "}" @punctuation.special)

(let_chain_operator) @keyword

; Attributes
(attribute
  "@" @attribute
  name: (identifier) @attribute)

(describe_block
  "@" @attribute
  "describe" @attribute)

; Keywords
(visibility) @keyword
(visibility ["pub" "pkg"] @keyword)

[
  "module"
  "import"
  "as"
  "const"
  "type"
  "newtype"
  "struct"
  "enum"
  "trait"
  "impl"
  "effect"
  "effects"
  "extern"
  "macro"
  "fn"
  "let"
  "mut"
  "local"
  "affine"
  "dyn"
  "where"
  "use"
  "defer"
  "errdefer"
  "comptime"
  "assert"
  "requires"
  "ensures"
  "decreases"
  "invariant"
  "theorem"
  "axiom"
  "derive"
  "attributes"
  "linear"
  "once"
  "by"
  "forall"
  "exists"
] @keyword

[
  "if"
  "else"
  "match"
] @keyword.conditional

[
  "for"
  "in"
  "while"
  "loop"
  "break"
  "continue"
] @keyword.repeat

[
  "return"
  "yield"
] @keyword.return

(function_modifiers) @keyword.coroutine

[
  "async"
  "await"
] @keyword.coroutine

(tactic_expression) @keyword

; Types
(type_identifier) @type
(struct_item name: (type_identifier) @type.definition)
(enum_item name: (type_identifier) @type.definition)
(newtype_item name: (type_identifier) @type.definition)
(type_alias_item name: (type_identifier) @type.definition)
(trait_item name: (type_identifier) @type.definition)
(effect_item name: (type_identifier) @type.definition)
(enum_variant name: (type_identifier) @constructor)

((identifier) @type.builtin
  (#any-of? @type.builtin
    "Int" "I8" "I16" "I32" "I64" "I128"
    "U8" "U16" "U32" "U64" "U128"
    "F16" "BF16" "F32" "F64"
    "Bool" "Char" "String" "Unit" "Never" "Self"
    "Array" "Option" "Result" "Map" "Set" "Deque" "Iterator"
    "Cell" "Slice" "StrView" "Bytes" "Nat" "Fin" "Matrix" "Tensor"))

((identifier) @type.builtin
  (#any-of? @type.builtin
    "Async" "Clock" "Console" "Database" "Environment"
    "FileSystem" "LLM" "Network" "Process" "Random"
    "Serial" "State" "Unsafe"))

((identifier) @type
  (#match? @type "^[A-Z]"))

; Functions & Methods
(function_item name: (identifier) @function)
(extern_function_item name: (identifier) @function)
(macro_item name: (identifier) @function.macro)
(theorem_item name: (identifier) @function)
(axiom_item name: (identifier) @function)

(call_expression
  function: (identifier) @function.call)

(call_expression
  function: (field_expression
    field: (identifier) @function.method.call))

(macro_invocation
  macro: (path) @function.macro
  "!" @function.macro)

; Variables, Fields, Parameters, Labels
(parameter
  pattern: (pattern
    (identifier_pattern
      (identifier) @variable.parameter)))

(field_declaration
  name: (identifier) @variable.member)

(field_initializer
  name: (identifier) @variable.member)

(field_expression
  field: (identifier) @variable.member)

(optional_field_expression
  field: (identifier) @variable.member)

(const_item
  name: (identifier) @constant)

(label) @label
(hole_expression) @variable.builtin

((identifier) @variable.builtin
  (#any-of? @variable.builtin "self" "result"))

; Operators & Punctuation
[
  "+" "-" "*" "/" "%" "**"
  "==" "!=" "<" "<=" ">" ">="
  "&&" "||" "!" "~" "&" "|" "^" "<<" ">>"
  "=" "+=" "-=" "*=" "/=" "%=" "&=" "|=" "^=" "<<=" ">>=" ".="
  "->" "=>" "<-" "|>" "??" "?." "?" "==>" ".." "..<" "..=" "is"
] @operator

[
  "(" ")" "[" "]" "{" "}"
] @punctuation.bracket

[
  "," "." ":" ";"
] @punctuation.delimiter
