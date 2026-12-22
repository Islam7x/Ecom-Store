import { Link } from "react-router-dom";
import { ShieldOff } from "lucide-react";

const Forbidden = () => (
  <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
    <span className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#ffdad6] text-[#ba1a1a]">
      <ShieldOff className="h-9 w-9" />
    </span>
    <p className="mb-3 text-xs font-bold uppercase tracking-widest text-[#ba1a1a]">
      403 · Forbidden
    </p>
    <h1 className="brand-heading mb-4 text-4xl font-bold text-[#1a146b]">
      Admin access required
    </h1>
    <p className="mb-8 text-[#474651]">
      Your account does not have permission to view this area. If you believe
      this is a mistake, contact the store administrator.
    </p>
    <div className="flex flex-wrap justify-center gap-3">
      <Link
        to="/"
        className="rounded-lg bg-[#1a146b] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#312e81]"
      >
        Back to store
      </Link>
      <Link
        to="/account"
        className="rounded-lg border border-[#c8c5d3] px-6 py-3 text-sm font-bold text-[#1a146b] transition hover:bg-[#f6f2fa]"
      >
        My account
      </Link>
    </div>
  </main>
);

export default Forbidden;
