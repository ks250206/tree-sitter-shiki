[
  (block)
  (field_declaration_list)
  (enum_variant_list)
  (trait_body)
  (impl_body)
  (match_block)
  (describe_body)
  (array_literal)
  (arguments)
  (parameters)
  (import_list)
] @indent.begin

[
  "}"
  "]"
  ")"
] @indent.branch @indent.end

[
  (line_comment)
  (block_comment)
  (multiline_string_literal)
  (raw_string_literal)
] @indent.ignore
