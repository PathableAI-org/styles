### React guarantees

Each of these is expected behaviour of the React package, and a break is a bug.

- **React parity**: every React example renders markup structurally equivalent to its HTML example.
- **Server-safe**: the component renders as a React Server Component without a client boundary and needs no design-system JavaScript. The one exception is an interactive component, such as `Accordion`, whose page says which of its parts are client code; you still import it from a Server Component, and the content you pass to it renders on the server.
- **Resolved references**: every generated ID is unique on the page and every generated ARIA or label reference resolves to the intended element.
- **CSS coverage**: using the component brings in exactly the styles CSS it renders.
- **Version-matched guidance**: the installed guidance for the component is generated from its component page and React examples at that version.
- **Supported React versions**: the package declares the React versions it supports, and each one is tested.
