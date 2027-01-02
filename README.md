# tree-sitter-shiki

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar and editor queries for the [Shiki](https://github.com/ks250206/shiki-lang) programming language.

Checked against [Shiki v0.15.2](https://github.com/ks250206/shiki-lang/releases/tag/v0.15.2).

## Features

- Full Shiki syntax: modules, imports, `fn` / `async fn` / `generator fn` / `ghost fn` / `lemma fn`, `struct` / tuple struct / unit struct / `affine struct`, `enum` / `affine enum`, `newtype ... where ...`, `trait` / `impl`, `effect` / `effects { ... | e }` / effect parameters (`trait Handler[effect e]`, `impl Handler[{ Database }]`), postfix `.await`, contracts (`requires` / `ensures` / `decreases` / `invariant`), `defer` / `errdefer`, `use <-`, `comptime`, `derive`, f-strings, struct defaults (`..`), `.=` updates, `if let` chains, newline-separated match arms and members, `theorem` / `axiom`, `extern "C"`, macros, pipelines (`|>`), patterns, Unicode identifiers, nested block comments (`/* /* ... */ */`), raw strings (`r#"..."#`), and multiline strings (`"""..."""`).
- Standard editor queries:
  - `queries/highlights.scm`
  - `queries/locals.scm`
  - `queries/indents.scm`
  - `queries/folds.scm`
  - `queries/textobjects.scm`

## Usage with Neovim

Use [`shiki.nvim`](https://github.com/ks250206/shiki.nvim) for full Neovim support (filetype detection, `shiki lsp --stdio`, formatting, and Tree-sitter integration).

Or register manually with `nvim-treesitter`:

```lua
vim.api.nvim_create_autocmd("User", {
  pattern = "TSUpdate",
  callback = function()
    require("nvim-treesitter.parsers").shiki = {
      install_info = {
        url = "https://github.com/ks250206/tree-sitter-shiki",
        queries = "queries",
      },
    }
  end,
})
```

## Development

```bash
npm install
npx tree-sitter generate
npx tree-sitter test
```

## License

MIT
