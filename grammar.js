/**
 * @file Tree-sitter grammar for the Shiki programming language
 * @author ks250206
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  IMPLIES: 1,
  OR: 2,
  AND: 3,
  COALESCE: 4,
  PIPELINE: 5,
  COMPARE: 6,
  RANGE: 7,
  BIT_OR: 8,
  BIT_XOR: 9,
  BIT_AND: 10,
  SHIFT: 11,
  ADD: 12,
  MUL: 13,
  POW: 14,
  UNARY: 15,
  POSTFIX: 16,
  CALL: 17,
  FIELD: 18,
};

function commaSep(rule) {
  return optional(commaSep1(rule));
}

function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)), optional(','));
}

module.exports = grammar({
  name: 'shiki',

  extras: $ => [
    /\s/,
    $.line_comment,
    $.block_comment,
  ],

  externals: $ => [
    $.block_comment,
    $.raw_string_literal,
    $.multiline_string_literal,
    $._newline,
  ],

  word: $ => $.identifier,

  inline: $ => [$._range_bound],

  conflicts: $ => [
    [$.module_path],
    [$.attribute],
    [$._expression, $.path],
    [$._expression, $.type_identifier_path],
    [$._expression, $.path, $.type_identifier_path],
    [$.path, $.qualified_path],
    [$.type_identifier_path, $.qualified_path],
    [$.path, $.identifier_pattern],
    [$.path, $.identifier_pattern, $.qualified_path],
    [$.type_identifier_path, $.identifier_pattern],
    [$.identifier_pattern, $.at_pattern],
    [$.struct_pattern, $.variant_pattern],
    [$._expression, $.type_arguments],
    [$.path, $.type_identifier_path],
    [$.unit_type, $.unit_expression],
    [$.unit_type, $.tuple_pattern],
    [$.parameters, $.function_type],
    [$.parameter, $._ident],
    [$.parameter, $.function_type, $._ident],
    [$.let_statement, $._ident],
    [$.dyn_type, $._ident],
    [$.function_modifiers, $._ident],
    [$.struct_item, $._ident],
    [$.enum_item, $._ident],
    [$.tactic_expression, $._ident],
    [$.function_modifiers, $.closure_expression],
    [$.use_statement, $._ident],
    [$.implicit_variant_expression, $._dot_variant_brace],
    [$.effect_row, $.block],
  ],

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice(
      $.module_declaration,
      $.import_declaration,
      $.describe_block,
      $.function_item,
      $.extern_function_item,
      $.macro_item,
      $.struct_item,
      $.enum_item,
      $.newtype_item,
      $.type_alias_item,
      $.const_item,
      $.trait_item,
      $.impl_item,
      $.effect_item,
      $.theorem_item,
      $.axiom_item,
      $.derive_item,
    ),

    // ---------- Comments ----------

    line_comment: _ => token(seq('//', /[^\n]*/)),

    // ---------- Attributes & Visibility ----------

    attribute: $ => seq(
      '@',
      field('name', $.identifier),
      optional(field('arguments', $.attribute_arguments)),
    ),

    attribute_arguments: $ => seq(
      '(',
      commaSep(choice(
        seq(field('key', $.identifier), '=', field('value', $._expression)),
        $._expression,
      )),
      ')',
    ),

    visibility: $ => prec.right(seq('pub', optional(seq('(', 'pkg', ')')))),

    _separator: $ => choice(',', ';', $._newline),

    // ---------- Module & Import ----------

    module_declaration: $ => seq(
      'module',
      field('name', $.module_path),
      optional(';'),
    ),

    module_path: $ => seq(
      $._ident,
      repeat(seq('.', $._ident)),
    ),

    import_declaration: $ => seq(
      optional($.visibility),
      'import',
      field('path', $.module_path),
      optional(choice(
        seq('as', field('alias', $.identifier)),
        seq('.', $.import_list),
      )),
      optional(';'),
    ),

    import_list: $ => seq(
      '{',
      commaSep(seq(
        field('name', $.identifier),
        optional(seq('as', field('alias', $.identifier))),
      )),
      '}',
    ),

    // ---------- Test Describe Block ----------

    describe_block: $ => seq(
      '@',
      'describe',
      '(',
      field('name', $._string),
      ')',
      field('body', $.describe_body),
    ),

    describe_body: $ => seq(
      '{',
      repeat(choice(
        $.describe_block,
        $.function_item,
        $.const_item,
        $.struct_item,
        $.enum_item,
        $.type_alias_item,
      )),
      '}',
    ),

    // ---------- Functions, Macros, Externs ----------

    function_modifiers: _ => repeat1(choice(
      'async',
      'generator',
      'ghost',
      'lemma',
    )),

    function_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      optional($.function_modifiers),
      'fn',
      field('name', $.identifier),
      optional(field('type_parameters', $.type_parameters)),
      field('parameters', $.parameters),
      optional(seq('->', field('return_type', $._type))),
      optional($.effects_clause),
      repeat($.contract_clause),
      optional(choice(
        field('body', $.block),
        ';',
      )),
    )),

    extern_function_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      'extern',
      field('abi', $.string_literal),
      'fn',
      field('name', $.identifier),
      field('parameters', $.parameters),
      optional(seq('->', field('return_type', $._type))),
      optional($.effects_clause),
      repeat($.contract_clause),
      optional(';'),
    )),

    macro_item: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      'macro',
      field('name', $.identifier),
      field('parameters', $.parameters),
      optional(seq('->', field('return_type', $._type))),
      field('body', $.block),
    ),

    parameters: $ => seq(
      '(',
      commaSep($.parameter),
      ')',
    ),

    parameter: $ => seq(
      optional('local'),
      optional('once'),
      field('pattern', $.pattern),
      optional(seq(':', field('type', $._type))),
      optional(seq('=', field('default', $._expression))),
    ),

    effects_clause: $ => seq(
      'effects',
      '{',
      commaSep($.effect_entry),
      optional(seq('|', field('row', $.identifier))),
      '}',
    ),

    effect_entry: $ => $.path,

    contract_clause: $ => choice(
      seq('requires', field('condition', $._expression)),
      seq('ensures', field('condition', $._expression)),
      seq('decreases', field('measure', $._expression)),
    ),

    // ---------- Structs, Enums, Newtypes, Type Aliases, Consts ----------

    struct_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      optional(choice('affine', 'linear')),
      'struct',
      field('name', $._type_identifier),
      optional(field('type_parameters', $.type_parameters)),
      choice(
        field('body', $.field_declaration_list),
        seq(field('body', $.tuple_field_list), optional(';')),
        optional(';'),
      ),
    )),

    field_declaration_list: $ => seq(
      '{',
      repeat(seq(
        choice($.field_declaration, $.invariant_clause),
        repeat($._separator),
      )),
      '}',
    ),

    field_declaration: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      field('name', $._ident),
      ':',
      field('type', $._type),
      optional(seq('=', field('default', $._expression))),
    ),

    tuple_field_list: $ => seq(
      '(',
      commaSep(seq(
        repeat($.attribute),
        optional($.visibility),
        field('type', $._type),
      )),
      ')',
    ),

    invariant_clause: $ => seq(
      'invariant',
      field('condition', $._expression),
    ),

    enum_item: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      optional(choice('affine', 'linear')),
      'enum',
      field('name', $._type_identifier),
      optional(field('type_parameters', $.type_parameters)),
      field('body', $.enum_variant_list),
    ),

    enum_variant_list: $ => seq(
      '{',
      repeat(seq($.enum_variant, repeat($._separator))),
      '}',
    ),

    enum_variant: $ => seq(
      repeat($.attribute),
      field('name', $._type_identifier),
      optional(choice(
        $.tuple_field_list,
        $.field_declaration_list,
      )),
    ),

    newtype_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      'newtype',
      field('name', $._type_identifier),
      optional(field('type_parameters', $.type_parameters)),
      '=',
      field('type', $._type),
      optional(seq('where', field('predicate', $._expression))),
      optional(';'),
    )),

    type_alias_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      'type',
      field('name', $._type_identifier),
      optional(field('type_parameters', $.type_parameters)),
      optional(seq('=', field('type', $._type))),
      optional(';'),
    )),

    const_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      'const',
      field('name', $.identifier),
      ':',
      field('type', $._type),
      '=',
      field('value', $._expression),
      optional(';'),
    )),

    // ---------- Traits, Impls, Effects ----------

    trait_item: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      'trait',
      field('name', $._type_identifier),
      optional(field('type_parameters', $.type_parameters)),
      optional(seq(':', $.trait_bounds)),
      field('body', $.trait_body),
    ),

    trait_body: $ => seq(
      '{',
      repeat(seq(choice(
        $.function_item,
        $.type_alias_item,
      ), repeat($._separator))),
      '}',
    ),

    impl_item: $ => seq(
      repeat($.attribute),
      'impl',
      optional(field('type_parameters', $.type_parameters)),
      field('target', $._type),
      optional(seq('for', field('type', $._type))),
      field('body', $.impl_body),
    ),

    impl_body: $ => seq(
      '{',
      repeat(seq(choice(
        $.function_item,
        $.type_alias_item,
        $.const_item,
      ), repeat($._separator))),
      '}',
    ),

    effect_item: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      'effect',
      field('name', $._type_identifier),
      field('parameters', $.parameters),
      optional(seq('->', field('return_type', $._type))),
      optional(';'),
    ),

    derive_item: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      'derive',
      field('trait', $.path),
      'for',
      field('type', $._type),
      optional(seq(':', $.trait_bounds)),
      optional(seq('attributes', field('attributes', $.derive_attributes))),
      field('body', $.impl_body),
    ),

    derive_attributes: $ => seq(
      '(',
      commaSep(seq(
        field('target', $.identifier),
        field('name', $.identifier),
        ':',
        field('type', $._type),
        optional(seq('=', field('default', $._expression))),
      )),
      ')',
    ),

    // ---------- Theorems & Axioms ----------

    theorem_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      'theorem',
      field('name', $._ident),
      optional(field('type_parameters', $.type_parameters)),
      field('parameters', $.theorem_parameters),
      ':',
      field('proposition', $._expression),
      optional(seq('by', field('proof', $.proof_block))),
      optional(';'),
    )),

    proof_block: $ => seq(
      '{',
      repeat(seq(choice(
        $.tactic_expression,
        $._statement,
      ), repeat($._separator))),
      '}',
    ),

    axiom_item: $ => prec.right(seq(
      repeat($.attribute),
      optional($.visibility),
      'axiom',
      field('name', $.identifier),
      optional(field('type_parameters', $.type_parameters)),
      field('parameters', $.theorem_parameters),
      ':',
      field('proposition', $._expression),
      optional(';'),
    )),

    theorem_parameters: $ => seq(
      '(',
      commaSep(seq(
        field('name', $.identifier),
        ':',
        field('type', choice($._type, $._expression)),
      )),
      ')',
    ),

    // ---------- Generics & Types ----------

    type_parameters: $ => seq(
      '[',
      commaSep1($.type_parameter),
      ']',
    ),

    type_parameter: $ => choice(
      seq('const', field('name', $.identifier), ':', field('type', $._type)),
      seq('effect', field('name', $.identifier)),
      seq(field('name', $.identifier), optional(seq(':', $.trait_bounds))),
    ),

    trait_bounds: $ => seq(
      $._type,
      repeat(seq('+', $._type)),
    ),

    type_arguments: $ => seq(
      '[',
      commaSep1(choice(
        $._type,
        $.effect_row,
        $.associated_type_binding,
        $.integer_literal,
        $.boolean_literal,
        seq($.path, '(', commaSep($._expression), ')'),
      )),
      ']',
    ),

    effect_row: $ => seq(
      '{',
      commaSep($.effect_entry),
      optional(seq('|', field('row', $.identifier))),
      '}',
    ),

    associated_type_binding: $ => seq(
      field('name', $.identifier),
      '=',
      field('type', $._type),
    ),

    parenthesized_type: $ => seq('(', $._type, ')'),

    _type: $ => choice(
      $.parenthesized_type,
      $.type_identifier_path,
      $.generic_type,
      $.dimension_type,
      $.function_type,
      $.tuple_type,
      $.dyn_type,
      $.unit_type,
    ),

    dimension_type: $ => choice(
      prec.left(PREC.MUL, seq($._type, choice('*', '/'), $._type)),
      prec.right(PREC.POW, seq($._type, '^', choice($.integer_literal, seq('-', $.integer_literal)))),
    ),

    type_identifier_path: $ => prec.left(seq(
      $._ident,
      repeat(seq('.', $._ident)),
    )),

    generic_type: $ => prec(PREC.CALL, seq(
      field('name', $.type_identifier_path),
      field('arguments', $.type_arguments),
    )),

    function_type: $ => prec.right(seq(
      optional('async'),
      'fn',
      '(',
      commaSep(seq(optional('local'), $._type)),
      ')',
      optional(seq('->', $._type)),
      optional($.effects_clause),
    )),

    tuple_type: $ => seq(
      '(',
      $._type,
      ',',
      commaSep($._type),
      ')',
    ),

    unit_type: _ => seq('(', ')'),

    dyn_type: $ => prec.right(seq(
      'dyn',
      $._type,
      repeat(seq('+', $._type)),
    )),

    // ---------- Blocks & Statements ----------

    block: $ => seq(
      '{',
      repeat(seq($._statement, repeat($._separator))),
      '}',
    ),

    _statement: $ => choice(
      $.let_statement,
      $.use_statement,
      $.defer_statement,
      $.errdefer_statement,
      $.assert_statement,
      $.function_item,
      $.const_item,
      $.struct_item,
      $.enum_item,
      $.type_alias_item,
      $.assignment_statement,
      $._expression,
    ),

    let_statement: $ => prec.right(seq(
      'let',
      optional('local'),
      field('pattern', $.pattern),
      optional(seq(':', field('type', $._type))),
      '=',
      field('value', $._expression),
      optional(seq('else', field('alternative', $.block))),
    )),

    use_statement: $ => seq(
      'use',
      optional(field('pattern', $.pattern)),
      '<-',
      field('value', $._expression),
    ),

    defer_statement: $ => seq(
      'defer',
      field('body', $.block),
    ),

    errdefer_statement: $ => seq(
      'errdefer',
      field('body', $.block),
    ),

    assert_statement: $ => seq(
      'assert',
      field('condition', $._expression),
    ),

    assignment_statement: $ => prec.right(seq(
      field('left', $._expression),
      field('operator', choice('=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '.=')),
      field('right', $._expression),
    )),

    // ---------- Expressions ----------

    _expression: $ => choice(
      $._ident,
      $.integer_literal,
      $.float_literal,
      $.boolean_literal,
      $.char_literal,
      $._string,
      $.hole_expression,
      $.array_literal,
      $.tuple_expression,
      $.unit_expression,
      $.parenthesized_expression,
      $.struct_literal,
      $.implicit_variant_expression,
      $.block,
      $.if_expression,
      $.match_expression,
      $.while_expression,
      $.loop_expression,
      $.for_expression,
      $.labeled_expression,
      $.closure_expression,
      $.comptime_expression,
      $.quantifier_expression,
      $.return_expression,
      $.break_expression,
      $.continue_expression,
      $.yield_expression,
      $.await_expression,
      $.unary_expression,
      $.binary_expression,
      $.is_expression,
      $.range_expression,
      $.try_expression,
      $.call_expression,
      $.macro_invocation,
      $.field_expression,
      $.optional_field_expression,
      $.index_expression,
    ),

    path: $ => prec.left(seq(
      $._ident,
      repeat(seq('.', $._ident)),
    )),

    hole_expression: $ => token(seq('?', /[a-zA-Z_\p{XID_Start}][\p{XID_Continue}]*/u)),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    unit_expression: _ => seq('(', ')'),

    tuple_expression: $ => seq(
      '(',
      $._expression,
      ',',
      commaSep($._expression),
      ')',
    ),

    array_literal: $ => seq(
      '[',
      commaSep(choice(
        $.spread_element,
        $._expression,
      )),
      ']',
    ),

    spread_element: $ => seq('..', $._expression),

    struct_literal: $ => prec(-1, seq(
      field('name', choice($.path, alias($._dot_variant_brace, $.implicit_variant_expression))),
      optional(field('type_arguments', $.type_arguments)),
      '{',
      repeat(seq(
        choice($.field_initializer, $.base_field_initializer),
        repeat($._separator),
      )),
      '}',
    )),

    // `.Variant {` is one decision: the name and brace belong to a literal.
    _dot_variant_brace: $ => prec(PREC.FIELD, seq('.', field('name', $.identifier))),

    field_initializer: $ => choice(
      seq(field('name', $._ident), ':', field('value', $._expression)),
      field('name', $._ident),
    ),

    base_field_initializer: $ => prec.right(seq('..', optional($._expression))),

    implicit_variant_expression: $ => prec(PREC.FIELD, seq(
      '.',
      field('name', $.identifier),
    )),

    // Control Flow

    if_expression: $ => prec.right(seq(
      'if',
      field('condition', $.if_condition),
      field('consequence', $.block),
      optional(seq(
        'else',
        field('alternative', choice($.if_expression, $.block)),
      )),
    )),

    if_condition: $ => seq(
      choice($.let_condition, $._expression),
      repeat(seq(
        alias($._and_let, $.let_chain_operator),
        field('pattern', $.pattern),
        '=',
        field('value', $._expression),
      )),
    ),

    // One token, so that it wins over `&&` continuing the previous value.
    _and_let: _ => token(seq('&&', /\s+/, 'let')),

    let_condition: $ => seq(
      'let',
      field('pattern', $.pattern),
      '=',
      field('value', $._expression),
    ),

    match_expression: $ => seq(
      'match',
      field('value', $._expression),
      field('body', $.match_block),
    ),

    match_block: $ => seq(
      '{',
      repeat(seq($.match_arm, repeat($._separator))),
      '}',
    ),

    match_arm: $ => seq(
      field('pattern', $.pattern),
      optional(seq('if', field('guard', $._expression))),
      '=>',
      field('value', $._expression),
    ),

    while_expression: $ => seq(
      'while',
      field('condition', $.if_condition),
      repeat($._loop_clause),
      field('body', $.block),
    ),

    _loop_clause: $ => seq(
      choice(
        $.invariant_clause,
        seq('decreases', field('measure', $._expression)),
      ),
      repeat($._separator),
    ),

    loop_expression: $ => seq(
      'loop',
      repeat($._loop_clause),
      field('body', $.block),
    ),

    for_expression: $ => seq(
      'for',
      field('pattern', $.pattern),
      'in',
      field('iterable', $._expression),
      repeat($._loop_clause),
      field('body', $.block),
    ),

    labeled_expression: $ => seq(
      field('label', $.label),
      ':',
      choice($.for_expression, $.while_expression, $.loop_expression),
    ),

    label: _ => token(seq("'", /[a-zA-Z_][a-zA-Z0-9_]*/)),

    closure_expression: $ => prec.right(seq(
      optional('async'),
      'fn',
      field('parameters', $.parameters),
      optional(seq('->', field('return_type', $._type))),
      optional($.effects_clause),
      field('body', $.block),
    )),

    comptime_expression: $ => prec(1, seq(
      'comptime',
      field('body', choice($.block, $.for_expression)),
    )),

    quantifier_expression: $ => prec.right(PREC.IMPLIES, seq(
      choice('forall', 'exists'),
      field('binding', $.identifier),
      ':',
      field('type', $._type),
      choice('::', '=>'),
      field('body', $._expression),
    )),

    tactic_expression: $ => prec(1, choice(
      'rfl',
      'symm',
      'simp',
      prec.right(seq(choice('exact', 'apply', 'trans'), $._expression)),
    )),

    return_expression: $ => prec.right(seq('return', optional($._expression))),
    break_expression: $ => prec.right(seq('break', optional($.label), optional($._expression))),
    continue_expression: $ => prec.right(seq('continue', optional($.label))),
    yield_expression: $ => prec.right(seq('yield', $._expression)),
    await_expression: $ => choice(
      prec.right(PREC.UNARY, seq('await', $._expression)),
      prec(PREC.FIELD, seq(field('value', $._expression), '.', 'await')),
    ),

    // Operators

    unary_expression: $ => prec(PREC.UNARY, seq(
      field('operator', choice('-', '!', '~')),
      field('operand', $._expression),
    )),

    binary_expression: $ => choice(
      prec.right(PREC.IMPLIES, seq(field('left', $._expression), field('operator', '==>'), field('right', $._expression))),
      prec.left(PREC.OR, seq(field('left', $._expression), field('operator', '||'), field('right', $._expression))),
      prec.left(PREC.AND, seq(field('left', $._expression), field('operator', '&&'), field('right', $._expression))),
      prec.left(PREC.COALESCE, seq(field('left', $._expression), field('operator', '??'), field('right', $._expression))),
      prec.left(PREC.PIPELINE, seq(field('left', $._expression), field('operator', '|>'), field('right', $._expression))),
      prec.left(PREC.COMPARE, seq(field('left', $._expression), field('operator', choice('==', '!=', '<', '<=', '>', '>=', 'in')), field('right', $._expression))),
      prec.left(PREC.BIT_OR, seq(field('left', $._expression), field('operator', '|'), field('right', $._expression))),
      prec.left(PREC.BIT_XOR, seq(field('left', $._expression), field('operator', '^'), field('right', $._expression))),
      prec.left(PREC.BIT_AND, seq(field('left', $._expression), field('operator', '&'), field('right', $._expression))),
      prec.left(PREC.SHIFT, seq(field('left', $._expression), field('operator', choice('<<', '>>')), field('right', $._expression))),
      prec.left(PREC.ADD, seq(field('left', $._expression), field('operator', choice('+', '-')), field('right', $._expression))),
      prec.left(PREC.MUL, seq(field('left', $._expression), field('operator', choice('*', '/', '%')), field('right', $._expression))),
      prec.right(PREC.POW, seq(field('left', $._expression), field('operator', '**'), field('right', $._expression))),
    ),

    is_expression: $ => prec.left(PREC.COMPARE, seq(
      field('value', $._expression),
      'is',
      field('pattern', $.pattern),
    )),

    range_expression: $ => choice(
      prec.left(PREC.RANGE, seq(field('start', $._expression), field('operator', choice('..<', '..=', '..')), optional(field('end', $._expression)))),
      prec.right(PREC.RANGE, seq(field('operator', choice('..<', '..=')), field('end', $._expression))),
    ),

    try_expression: $ => prec(PREC.POSTFIX, seq(
      field('value', $._expression),
      '?',
    )),

    call_expression: $ => prec(PREC.CALL, seq(
      field('function', $._expression),
      optional(field('type_arguments', $.type_arguments)),
      field('arguments', $.arguments),
    )),

    macro_invocation: $ => prec(PREC.CALL, seq(
      field('macro', $.path),
      '!',
      field('arguments', $.arguments),
    )),

    arguments: $ => seq(
      '(',
      commaSep($.argument),
      ')',
    ),

    argument: $ => choice(
      seq(field('label', $._ident), ':', optional(field('value', $._expression))),
      $._expression,
    ),

    field_expression: $ => prec(PREC.FIELD, seq(
      field('value', $._expression),
      '.',
      field('field', choice($._ident, $.integer_literal)),
    )),

    optional_field_expression: $ => prec(PREC.FIELD, seq(
      field('value', $._expression),
      '?.',
      field('field', choice($._ident, $.integer_literal)),
    )),

    index_expression: $ => prec(PREC.CALL, seq(
      field('value', $._expression),
      '[',
      field('index', commaSep1($._expression)),
      ']',
    )),

    // ---------- Patterns ----------

    pattern: $ => choice(
      $.wildcard_pattern,
      $.identifier_pattern,
      $.literal_pattern,
      $.range_pattern,
      $.prefix_pattern,
      $.tuple_pattern,
      $.array_pattern,
      $.struct_pattern,
      $.variant_pattern,
      $.or_pattern,
      $.at_pattern,
    ),

    wildcard_pattern: _ => '_',

    identifier_pattern: $ => seq(
      optional('mut'),
      $._ident,
    ),

    literal_pattern: $ => choice(
      $.integer_literal,
      seq('-', $.integer_literal),
      $.float_literal,
      seq('-', $.float_literal),
      $.boolean_literal,
      $.char_literal,
      $._string,
    ),

    range_pattern: $ => prec.left(PREC.RANGE, seq(
      field('start', $._range_bound),
      field('operator', choice('..=', '..<')),
      field('end', $._range_bound),
    )),

    _range_bound: $ => choice($.literal_pattern, $.path),

    prefix_pattern: $ => prec.left(PREC.RANGE, seq(
      field('prefix', $._string),
      '..',
      field('rest', $.pattern),
    )),

    tuple_pattern: $ => seq(
      '(',
      commaSep($.pattern),
      ')',
    ),

    array_pattern: $ => seq(
      '[',
      commaSep(choice(
        $.rest_pattern,
        $.pattern,
      )),
      ']',
    ),

    rest_pattern: $ => seq('..', optional($.identifier)),

    struct_pattern: $ => seq(
      field('name', choice($.path, $.implicit_variant_expression)),
      '{',
      commaSep(choice(
        $.field_pattern,
        $.rest_pattern,
      )),
      '}',
    ),

    field_pattern: $ => choice(
      seq(field('name', $._ident), ':', field('pattern', $.pattern)),
      seq(optional('mut'), field('name', $._ident)),
    ),

    qualified_path: $ => prec.left(seq(
      $._ident,
      repeat1(seq('.', $._ident)),
    )),

    variant_pattern: $ => choice(
      prec(PREC.CALL, seq(
        field('name', choice($.path, $.implicit_variant_expression)),
        '(',
        commaSep($.pattern),
        ')',
      )),
      field('name', $.qualified_path),
      field('name', $.implicit_variant_expression),
    ),

    or_pattern: $ => prec.left(PREC.BIT_OR, seq(
      $.pattern,
      '|',
      $.pattern,
    )),

    at_pattern: $ => prec.right(seq(
      field('name', $._ident),
      '@',
      field('pattern', $.pattern),
    )),

    // ---------- Literals & Identifiers ----------

    format_string: $ => seq(
      'f"',
      repeat(choice(
        $.escape_sequence,
        alias(token.immediate(choice('{{', '}}')), $.escape_sequence),
        $.format_interpolation,
        alias(token.immediate(prec(1, /[^"\\{}]+/)), $.string_content),
      )),
      token.immediate('"'),
    ),

    format_interpolation: $ => seq(
      token.immediate('{'),
      field('value', $._expression),
      optional(field('format', $.format_specifier)),
      '}',
    ),

    format_specifier: _ => token(seq(':', /[^}"\n]*/)),

    _string: $ => choice(
      $.format_string,
      $.raw_string_literal,
      $.multiline_string_literal,
      $.string_literal,
    ),

    string_literal: $ => seq(
      '"',
      repeat(choice(
        $.escape_sequence,
        $.string_interpolation,
        $.string_content,
      )),
      '"',
    ),

    string_content: _ => token.immediate(prec(1, choice(/[^"\\$]+/, '$'))),

    string_interpolation: $ => seq(
      '${',
      $._expression,
      '}',
    ),

    escape_sequence: _ => token.immediate(seq(
      '\\',
      choice(
        /[nrt0\\'"$]/,
        /u\{[0-9a-fA-F]+\}/,
      ),
    )),

    char_literal: _ => token(seq(
      "'",
      choice(
        /[^'\\\n]/,
        seq('\\', choice(/[nrt0\\'"]/, /u\{[0-9a-fA-F]+\}/)),
      ),
      "'",
    )),

    integer_literal: _ => token(seq(
      choice(
        /0[xX][0-9a-fA-F][0-9a-fA-F_]*/,
        /0[oO][0-7][0-7_]*/,
        /0[bB][01][01_]*/,
        /[0-9][0-9_]*/,
      ),
      optional(choice('i8', 'i16', 'i32', 'i64', 'i128', 'u8', 'u16', 'u32', 'u64', 'u128')),
    )),

    float_literal: _ => token(seq(
      /[0-9][0-9_]*/,
      choice(
        seq('.', /[0-9][0-9_]*/, optional(seq(/[eE][+-]?/, /[0-9][0-9_]*/))),
        seq(/[eE][+-]?/, /[0-9][0-9_]*/),
      ),
      optional(choice('f16', 'bf16', 'f32', 'f64')),
    )),

    boolean_literal: _ => choice('true', 'false'),

    identifier: _ => /[\p{XID_Start}_][\p{XID_Continue}]*/u,

    _ident: $ => choice(
      $.identifier,
      alias(choice(
        'local',
        'affine',
        'comptime',
        'effect',
        'dyn',
        'theorem',
        'axiom',
        'lemma',
        'ghost',
        'generator',
        'by',
        'exact',
        'apply',
        'trans',
        'rfl',
        'symm',
        'simp',
        'derive',
        'pkg',
        'exists',
        'forall',
        'use',
        'attributes',
        'linear',
        'once',
      ), $.identifier),
    ),

    _type_identifier: $ => alias($.identifier, $.type_identifier),
  },
});
