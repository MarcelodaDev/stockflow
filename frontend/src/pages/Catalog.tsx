import { useState } from 'react';
import { products } from '../data/products';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';

export const Catalog = () => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'creatina' | 'proteina' | 'salud' | 'otros'>('all');

  const categories = [
    { id: 'all', name: 'Todos' },
    { id: 'proteina', name: 'Proteínas' },
    { id: 'creatina', name: 'Creatinas' },
    { id: 'salud', name: 'Salud' },
    { id: 'otros', name: 'Otros' }
  ];

  const filteredProducts = activeCategory === 'all' 
    ? products 
    : products.filter(p => p.category === activeCategory);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <header className="mb-8 sm:mb-12 text-center">
        <h1 className="text-3xl sm:text-5xl md:text-6xl mb-4 sm:mb-6 font-akshar tracking-tight text-text-main">
          Potencia tu <span className="text-primary">Rendimiento</span>
        </h1>
        <p className="text-secondary text-base sm:text-xl max-w-2xl mx-auto mb-8 sm:mb-10 px-4">
          Descubre nuestra selección premium de suplementos para llevar tus límites al siguiente nivel.
        </p>

        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8 sm:mb-12 px-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as any)}
              className={`px-4 py-2 sm:px-6 sm:py-3 rounded-full text-sm sm:text-base font-bold transition-all shadow-sm ${
                activeCategory === cat.id 
                ? 'bg-primary text-white scale-105 shadow-primary/20' 
                : 'bg-surface text-text-main hover:bg-gray-100 border border-gray-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-8">
        {filteredProducts.map((product) => (
          <Link 
            key={product.id} 
            to={`/producto/${product.id}`}
            className="group bg-surface rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 border border-gray-100 flex flex-col h-full"
          >
            <div className="aspect-square overflow-hidden bg-gray-50 relative p-4 sm:p-6">
              <img 
                src={product.image} 
                alt={product.name}
                loading="lazy"
                className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-700" 
              />
              <div className="absolute top-2 left-2 sm:top-4 sm:left-4">
                <span className="bg-white/90 backdrop-blur-sm text-primary text-[9px] sm:text-[10px] font-black uppercase tracking-widest px-2 py-0.5 sm:px-3 sm:py-1 rounded-full shadow-sm border border-primary/10">
                  {product.category}
                </span>
              </div>
            </div>
            <div className="p-4 sm:p-6 flex flex-col flex-1">
              <h2 className="text-base sm:text-xl mb-2 sm:mb-3 group-hover:text-primary transition-colors line-clamp-2 leading-tight h-10 sm:h-14">
                {product.name}
              </h2>
              <div className="mt-auto flex justify-between items-center">
                <span className="text-lg sm:text-2xl font-black text-text-main">${product.price.toFixed(2)}</span>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
                  <Search size={16} className="sm:w-[18px]" />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
