# @chepchik/bind-form — typed form validation for vanilla TypeScript

English | [Русский](README.ru.md)

![coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/Egortex/spa-toolkit/main/packages/bind-form/coverage-badge.json) ![size](https://img.shields.io/bundlephobia/minzip/@chepchik/bind-form)

A dependency-free form engine for real HTML forms. It provides typed values, synchronous and asynchronous validation, server error mapping, form state and accessibility without a UI framework.

## Why use it?

Forms repeatedly need submit handling, validation, error messages and accessible feedback. `createForm` brings these together while preserving standard HTML form behavior, including submission with Enter. The existing `bindForm` API remains available for string-valued forms. Use the package independently or with [spa-toolkit](../../README.md).

## Installation

```sh
npm install @chepchik/bind-form
```

## Quick start

```html
<form id="signup">
  <label>Name <input name="name" /></label>
  <span data-error-for="name"></span>
  <label>Age <input name="age" type="number" /></label>
  <span data-error-for="age"></span>
  <button type="submit">Submit</button>
</form>
```

```ts
import { createForm } from "@chepchik/bind-form";

const form = document.querySelector<HTMLFormElement>("#signup")!;
const handle = createForm(form, {
  schema: {
    name: { required: "Enter your name" },
    age: { type: "number", min: { value: 18, message: "Minimum age is 18" } },
  },
  validateOn: "input",
  onSubmit(values) {
    console.log(values.name, values.age); // string, number
  },
});

// Call handle() when removing the form.
```

## `createForm(form, options)`

Creates a typed form and returns a callable handle. Schema keys must match form field `name` attributes.

| Option | Purpose |
| --- | --- |
| `schema` | Required map of field names to `FieldSchema`. |
| `initialValues` | Optional initial values written to form fields. |
| `errorElement` | Element for the form-level error; must support `hidden`. |
| `validateOn` | Additionally validate fields on `"input"` or `"blur"`. |
| `resolver` | Optional form-level sync or async validation after field validation. |
| `onStateChange` | Receives a state snapshot on changes. |
| `disableSubmitWhilePending` | Disable submit controls during `onSubmit`; defaults to `true`. |
| `onSubmit(values, form)` | Required callback invoked after successful validation. |
| `resetOnSuccess` | Reset after a successful submission. |
| `errorMessages` | Map server error codes to messages. |

### Field schema

- `type`: `"text"` (default, `string`), `"number"` (`number`), `"checkbox"` (`boolean`), or `"multiselect"` (`string[]`).
- `required`: message for an empty field.
- `pattern`, `minLength`, `maxLength`, `min`, `max`: constraints as `{ value, message }`.
- `parse(raw)` and `serialize(value)`: custom conversion; `parse` is not used for multiselect.
- `validate(value, values)`: synchronous custom validator returning an error message or `undefined`.
- `async(value, values)`: asynchronous field validator, run only when synchronous rules pass.

On submit, validation proceeds through synchronous rules, per-field async rules, the form-level resolver, then `onSubmit`. Field errors appear in elements with `data-error-for="<field>"`.

### Form handle and state

- `handle()` removes form listeners.
- `getValues()` returns typed values; `setValue(field, value)` writes a typed value.
- `setValues(values)` writes a partial object of typed values and emits one final state notification. An empty object does nothing. It does not dispatch input events or invoke `watch` callbacks.
- `setError(field, message)` sets or clears a field error; `setFormError(message)` sets or clears the form-level error.
- `reset()` resets the form and state; `getState()` returns a snapshot.
- `watch(field, callback)` subscribes to field changes and returns an unsubscribe function.
- The state contains `values`, `errors`, optional `formError`, `touched`, `dirty`, `isDirty` and `isSubmitting`.

### Server errors

```ts
import { createForm, FormSubmitError } from "@chepchik/bind-form";

const form = document.querySelector<HTMLFormElement>("#signup")!;
createForm(form, {
  schema: { email: { required: "Enter your email" } },
  errorMessages: { EMAIL_TAKEN: "Email is already in use" },
  async onSubmit(values) {
    const response = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (response.status === 422) {
      throw new FormSubmitError(await response.json());
    }
    if (!response.ok) throw new Error("Request failed");
  },
});
```

`FormSubmitError(errors, message?)` accepts an array of `{ field?, code?, message? }`. `mapServerErrors(response, knownFields, errorMessages?)` returns `{ fieldErrors, formError }`. Unknown or missing field names become form-level errors. Messages resolve from the code map, then `message`, then `code`, then a fallback.

## Accessibility

Both form APIs wire `aria-invalid`, `aria-describedby` and error elements with `role="alert"` / `aria-live`. On invalid submit, focus moves to the first invalid field in DOM order. Provide labels and error elements for each field.

## `bindForm(form, options)`

The existing string-valued API uses `schema`, `errorElement`, `validateOn`, `resolver`, `onStateChange`, `disableSubmitWhilePending`, `onSubmit` and `resetOnSuccess`. It returns a callable handle with `getValues`, `setValue`, `setError`, `reset`, `getState` and `watch`. Field values are strings. `bindForm` remains supported; `createForm` is recommended for typed values, async field validation and server-error mapping.

## Low-level exports and types

- `createEngine(form, options)` exposes the common engine. `fields` contains `{ name, schema }` entries; options also include the callbacks above, `mapSubmitError` and `skipLabelWarning`. Its handle exposes the same methods as `createForm`, but `setValue` accepts a raw string.
- `serializeFieldValue(schema, value)` serializes a value for the engine. `runSyncRules`, `runFieldPipeline` and `runFormPipeline` expose validation stages.
- `applyFieldAccessibility`, `ensureErrorElementA11y`, `focusFirstInvalidField` and `warnIfLabelMissing` expose accessibility helpers.
- Public types include `FieldRule`, `FieldSchema`, `FieldType`, `SyncFieldRules`, `FormValues`, `FormErrors`, `ValidateTrigger`, `FormState`, `TypedFormState`, `InferValues`, `InferErrors`, `BindFormOptions`, `BindFormHandle`, `FormHandle`, `CreateFormOptions`, `EngineField`, `EngineHandle`, `EngineOptions`, `ServerError`, `ServerErrorResponse` and `MappedServerErrors`. See the [type declarations](src/types.ts) and [source exports](src/index.ts) for exact signatures.

See the [Russian guide](README.ru.md) for additional examples and the [OOP Task List](../../examples/oop-tasklist/README.md) for a complete application.


### Low-level validation and accessibility signatures

- `runSyncRules(rule, raw)` returns the first built-in sync error.
- `runFieldPipeline(schema, raw, value, values, coercionError?)` returns a promise of the field error.
- `runFormPipeline(fields, getSchema, getRaw, getValue, values, getCoercionError?)` returns a promise of field errors.
- `applyFieldAccessibility(input, field, errorElement, hasError)` updates field accessibility attributes; `ensureErrorElementA11y(errorElement)` configures the error element.
- `focusFirstInvalidField(form, errors)` focuses the first invalid field; `warnIfLabelMissing(form, field)` emits a development warning for a missing label.
