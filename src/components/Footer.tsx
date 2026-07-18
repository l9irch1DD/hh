import React from 'react';

export default function Footer() {
  return (
    <footer className="py-10 border-t border-white/10 bg-black">
      <div className="max-w-7xl mx-auto px-6 text-center text-[10px] uppercase tracking-widest text-zinc-600">
        &copy; {new Date().getFullYear()} Blackstylna. All rights reserved.
      </div>
    </footer>
  );
}
