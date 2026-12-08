import Navbar from './Navbar.jsx';

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

export default function Shell({ subtitle, children, wide = false }) {
  return (
    <div className="app">
      <Backdrop />
      <Navbar subtitle={subtitle} />
      <main className={`page-in mx-auto px-3 pb-36 pt-5 sm:px-4 lg:pb-14 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>
        {children}
      </main>
    </div>
  );
}
