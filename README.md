# Quanqiukefei

A free, open source flight logbook. No server, no account: your flights stay in your browser.

## Develop

    pnpm install
    pnpm dev
    pnpm verify   # must pass on every commit

When bisecting, delete generated files after each checkout:

    rm -rf .svelte-kit build src/lib/paraglide project.inlang/cache
