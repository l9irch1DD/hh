import React from 'react';
import { Menu, ShoppingCart, Search, User } from 'lucide-react';
import { motion } from 'motion/react';

export default function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-10">
          <button className="flex items-center gap-2 p-2 hover:bg-white/5 rounded-xl transition-all">
            <Menu size={20} />
            <span className="text-[10px] font-bold uppercase tracking-widest hidden md:block">Catalog</span>
          </button>
          
          <nav className="hidden lg:flex items-center gap-8">
            <a href="#" className="text-[11px] font-bold uppercase tracking-[0.2em] hover:text-red-600 transition-colors">Vault</a>
            <a href="#" className="text-[11px] font-bold uppercase tracking-[0.2em] hover:text-red-600 transition-colors">Bands</a>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-3 hover:bg-white/5 rounded-full transition-all">
            <Search size={20} />
          </button>
          <button className="p-3 hover:bg-white/5 rounded-full transition-all relative">
            <ShoppingCart size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}
