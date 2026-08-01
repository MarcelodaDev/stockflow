import { combos } from '../data/combos';
import { ShoppingBag, CheckCircle2 } from 'lucide-react';

export const Combos = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <header className="mb-12 text-center">
        <h1 className="text-4xl md:text-5xl mb-4 text-text-main font-akshar">Combos Exclusivos</h1>
        <p className="text-secondary text-lg max-w-2xl mx-auto">
          Ahorra con nuestros paquetes pre-armados diseñados para tus objetivos específicos.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {combos.map((combo) => (
          <div key={combo.id} className="bg-surface rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all border border-gray-100 flex flex-col">
            <div className="p-8 flex-1">
              <h2 className="text-2xl mb-2 text-text-main">{combo.name}</h2>
              {combo.description && (
                <p className="text-primary font-bold text-sm mb-6 bg-primary/5 p-3 rounded-xl border border-primary/10">
                  🎁 {combo.description}
                </p>
              )}
              
              <div className="flex -space-x-4 mb-8 overflow-hidden">
                {combo.products.map((product, idx) => (
                  <div key={idx} className="w-20 h-20 rounded-full border-4 border-surface bg-gray-50 overflow-hidden shadow-sm relative z-[10-idx]">
                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>

              <div className="space-y-4 mb-8">
                {combo.products.map((product, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <CheckCircle2 size={18} className="text-green-500 flex-shrink-0" />
                    <span className="text-secondary text-sm">{product.name}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-bg-main p-8 border-t border-gray-100">
              <div className="flex justify-between items-end mb-6">
                <div>
                  <p className="text-gray-400 line-through text-sm">${combo.totalPrice.toFixed(2)}</p>
                  <p className="text-3xl font-bold text-text-main">${combo.discountPrice.toFixed(2)}</p>
                </div>
                <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                  Ahorras ${(combo.totalPrice - combo.discountPrice).toFixed(2)}
                </span>
              </div>
              <button 
                onClick={() => {
                  const items = combo.products.map(p => p.name).join(', ');
                  const text = `Hola, estoy interesado en el ${combo.name}. Que contiene: ${items}. Total: $${combo.discountPrice.toFixed(2)}`;
                  window.open(`https://wa.me/593999984883?text=${encodeURIComponent(text)}`, '_blank');
                }}
                className="w-full bg-primary text-white font-bold py-4 rounded-2xl shadow-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
              >
                <ShoppingBag size={20} /> Pedir por WhatsApp
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
