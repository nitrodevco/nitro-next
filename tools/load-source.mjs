/**
 * How a `.test.mjs` file loads the repository's TypeScript: transpiled with esbuild (TypeScript 7 has no
 * `transpileModule`), then run in a fresh context with stubs for what it imports.
 *
 * - `sourceUrl`, `readSource`: a file by its path from `packages/` (`nitro-react/src/chat/chatFlow.ts`),
 *   wherever the test is.
 * - `transpile`: CommonJS by default, an ES module (`format: 'esm'`, for an `import()` of a `data:`
 *   url), or a plain script (`format: 'script'`, for code with no imports or exports). Its CommonJS
 *   writes its exports onto the context's `exports` object. Class fields keep ES2022's define
 *   semantics.
 * - `loadModule`: one module run in a context holding `globals`, its exports back. Imports are
 *   answered from `dependencies`: a map, where one it does not list fails the test, or a function of
 *   the specifier. `loadSource` takes a `.ts` file's path from `packages/`, without the extension,
 *   instead of its source.
 * - `createLoader`: a module and what it imports. An import `external` names is that stub, a
 *   relative one the real source (`<name>.ts`, else `<name>/index.ts`) or the parsed data of a
 *   `.json`; anything else fails the test. Modules are cached by url across the loader's loads, and
 *   before they run, so a cycle completes.
 * - `classMembers`: the source of some members of a module's first class, in their order, for a test
 *   of methods on a class it cannot construct (a canvas with no GPU).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import { parse } from '@babel/parser';
import { transformSync } from 'esbuild';

export const sourceUrl = path => new URL(`../packages/${path}`, import.meta.url);

export const readSource = path => readFileSync(sourceUrl(path), 'utf8');

export const transpile = (source, { format = 'cjs', tsx = false } = {}) => {
    const { code } = transformSync(source, {
        loader: tsx ? 'tsx' : 'ts',
        format: (format === 'script') ? undefined : format,
        target: 'es2022',
        tsconfigRaw: { compilerOptions: { useDefineForClassFields: true } },
    });

    // esbuild's CommonJS assigns `module.exports`; the tests hand the module an `exports` object.
    return (format === 'cjs') ? `var module = { exports: {} };\n${code}\nObject.defineProperties(exports, Object.getOwnPropertyDescriptors(module.exports));\n` : code;
};

export const loadModule = (source, dependencies = {}, globals = {}) => {
    const exports = {};
    const require = (typeof dependencies === 'function')
        ? dependencies
        : (name) => {
                assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);

                return dependencies[name];
            };

    runInNewContext(transpile(source), { ...globals, exports, require });

    return exports;
};

export const loadSource = (path, dependencies, globals) => loadModule(readSource(`${path}.ts`), dependencies, globals);

export const createLoader = () => {
    const cache = new Map();
    const load = (url, external = {}, globals = {}) => {
        if (cache.has(url.href)) return cache.get(url.href);

        const exports = {};

        cache.set(url.href, exports);

        runInNewContext(transpile(readFileSync(url, 'utf8')), { ...globals, exports, require: (name) => {
            if (Object.hasOwn(external, name)) return external[name];

            assert.ok(name.startsWith('.'), `Unexpected dependency: ${name}`);

            // Data beside the source (the packet manifest the header maps read), as the bundler hands it over.
            if (name.endsWith('.json')) return JSON.parse(readFileSync(new URL(name, url), 'utf8'));

            const file = new URL(`${name}.ts`, url);

            return load(existsSync(file) ? file : new URL(`${name}/index.ts`, url), external, globals);
        } });

        return exports;
    };

    return load;
};

export const classMembers = (source, names) => {
    const { program } = parse(source, { sourceType: 'module', plugins: [ 'typescript' ] });
    const statement = program.body.find(node => (node.type === 'ClassDeclaration') || (node.declaration?.type === 'ClassDeclaration'));
    const declaration = (statement.type === 'ClassDeclaration') ? statement : statement.declaration;

    return declaration.body.body
        .filter(member => names.includes(member.key?.name ?? member.key?.id?.name))
        .map(member => source.slice(member.start, member.end));
};
