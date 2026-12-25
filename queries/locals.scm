; Scopes
[
  (block)
  (function_item)
  (closure_expression)
  (for_expression)
  (while_expression)
  (loop_expression)
  (if_expression)
  (match_arm)
] @local.scope

; Definitions
(parameter
  pattern: (pattern
    (identifier_pattern
      (identifier) @local.definition.parameter)))

(let_statement
  pattern: (pattern
    (identifier_pattern
      (identifier) @local.definition.var)))

(for_expression
  pattern: (pattern
    (identifier_pattern
      (identifier) @local.definition.var)))

(function_item
  name: (identifier) @local.definition.function)

(const_item
  name: (identifier) @local.definition.constant)

(struct_item
  name: (type_identifier) @local.definition.type)

(enum_item
  name: (type_identifier) @local.definition.type)

; References
(identifier) @local.reference
