export const metadata = { title: "Sin conexión · Atelier Suites" };

/** Página servida por el Service Worker cuando no hay red. */
export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-32 text-center">
      <p className="overline mb-6">Sin conexión</p>
      <h1 className="display text-5xl md:text-7xl">El silencio<br />también es lujo.</h1>
      <p className="mx-auto mt-8 max-w-md text-sm leading-loose text-bone-dim">
        No hay red en este momento. Sus reservas confirmadas siguen visibles desde
        «Mis reservas» — en cuanto recupere la conexión, todo se sincronizará.
      </p>
    </div>
  );
}
