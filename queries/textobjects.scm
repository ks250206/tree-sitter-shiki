(function_item) @function.outer
(function_item body: (block) @function.inner)
(closure_expression) @function.outer
(closure_expression body: (block) @function.inner)

(struct_item) @class.outer
(struct_item body: (_) @class.inner)
(enum_item) @class.outer
(enum_item body: (_) @class.inner)
(trait_item) @class.outer
(trait_item body: (_) @class.inner)
(impl_item) @class.outer
(impl_item body: (_) @class.inner)

(if_expression) @conditional.outer
(match_expression) @conditional.outer

(for_expression) @loop.outer
(while_expression) @loop.outer
(loop_expression) @loop.outer

(parameter) @parameter.outer
(argument) @parameter.outer

(line_comment) @comment.outer
(block_comment) @comment.outer
