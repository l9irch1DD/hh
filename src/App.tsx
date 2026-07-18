import React from 'react';
import Header from './components/Header';
import Footer from './components/Footer';

export default function App() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Header />
      <main className="pt-20">
        <h1 className="text-center text-4xl p-20">Premium Rock & Metal Merch</h1>
      </main>
      <Footer />
    </div>
  );
}
