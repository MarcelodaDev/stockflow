import { useState, useMemo, useEffect } from 'react';
import { products } from '../data/products';
import { combos } from '../data/combos';
import { useCustomComboStore } from '../store/useComboStore';
import { Plus, Minus, Trash2, ShoppingBag, Sparkles } from 'lucide-react';

export const CustomCombo = () => {
  const { selectedProducts, totalPrice, addProduct, removeProduct, clearCombo } = useCustomComboStore();
  const [activeCategory, setActiveCategory] = useState<'all' | 'creatina' | 'proteina' | 'salud' | 'otros'>('all');
  const [benefit, setBenefit] = useState<'discount_8' | 'discount_5_gifts' | 'free_shipping'>('discount_8');

  const qualifyingProductsCount = selectedProducts.filter(p => p.category !== 'otros').length;

  useEffect(() => {
    if (qualifyingProductsCount < 3 && benefit === 'free_shipping') {
      setBenefit('discount_8');
    }
  }, [qualifyingProductsCount, benefit]);

  const matchCombo = useMemo(() => {
    return combos.find(c => {
      if (c.products.length !== selectedProducts.length) return false;
      const comboIds = [...c.products].map(p => p.id).sort();
      const selectedIds = [...selectedProducts].map(p => p.id).sort();
      return comboIds.every((id, idx) => id === selectedIds[idx]);
    });
  }, [selectedProducts]);

  const { finalPrice, benefitText, originalPrice } = useMemo(() => {
    const origPrice = totalPrice;
    if (qualifyingProductsCount < 2) {
      return { finalPrice: totalPrice, benefitText: '', originalPrice: origPrice };
    }
    if (benefit === 'discount_8') {
      return { finalPrice: Math.ceil(totalPrice * 0.92), benefitText: ' (Beneficio: 8% de descuento)', originalPrice: origPrice };
    }
    if (benefit === 'discount_5_gifts') {
      if (matchCombo) {
        return { 
          finalPrice: matchCombo.discountPrice, 
          benefitText: ' (Beneficio: 5% de descuento + Regalos)', 
          originalPrice: matchCombo.totalPrice 
        };
      }
      return { finalPrice: Math.ceil(totalPrice * 0.95), benefitText: ' (Beneficio: 5% de descuento + Regalos)', originalPrice: origPrice };
    }
    return { finalPrice: totalPrice, benefitText: ' (Beneficio: Envío Gratis)', originalPrice: origPrice };
  }, [qualifyingProductsCount, totalPrice, benefit, matchCombo]);

  const handleConfirm = () => {
    const productNames = selectedProducts.map(p => p.name).join(', ');
    const text = `Hola, quiero armar este combo personalizado: ${productNames}. Total a pagar: $${finalPrice.toFixed(2)}${benefitText}`;
    window.open(`https://wa.me/593999984883?text=${encodeURIComponent(text)}`, '_blank');
  };

  const filteredProducts = activeCategory === 'all' 
    ? products 
    : products.filter(p => p.category === activeCategory);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
      <header className="mb-8 sm:mb-12 text-center">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1.5 sm:px-4 sm:py-2 rounded-full mb-4 font-bold text-xs sm:text-sm">
          <Sparkles size={16} /> Herramienta Interactiva
        </div>
        <h1 className="text-3xl sm:text-5xl mb-3 sm:mb-4 font-akshar text-text-main">Crea tu Pack a Medida</h1>
        <p className="text-secondary text-sm sm:text-lg max-w-2xl mx-auto px-4">
          Selecciona tus suplementos favoritos y construye un combo personalizado que se adapte a tus metas.
        </p>
      </header>

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
        {/* Lista de productos disponibles */}
        <div className="lg:flex-1 space-y-6">
          <div className="flex flex-wrap gap-2 mb-4 sm:mb-6 overflow-x-auto pb-2 sm:pb-0 px-2 sm:px-0">
            {[
              { id: 'all', name: 'Todos' },
              { id: 'proteina', name: 'Proteínas' },
              { id: 'creatina', name: 'Creatinas' },
              { id: 'salud', name: 'Salud' },
              { id: 'otros', name: 'Otros' }
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id as any)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex-shrink-0 ${
                  activeCategory === cat.id 
                  ? 'bg-text-main text-white' 
                  : 'bg-white text-secondary hover:bg-gray-100 border border-gray-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 px-2 sm:px-0">
            {filteredProducts.map((product) => (
              <div key={product.id} className="bg-surface rounded-2xl p-3 sm:p-4 flex gap-4 shadow-sm border border-gray-100 hover:border-primary/30 transition-all group">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-50 rounded-xl overflow-hidden flex-shrink-0 p-1 sm:p-2">
                  <img src={product.image} alt={product.name} className="w-full h-full object-contain group-hover:scale-110 transition-transform" />
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-[13px] sm:text-sm leading-tight mb-1 line-clamp-2">{product.name}</h3>
                    <p className="text-primary font-black text-sm sm:text-base">${product.price.toFixed(2)}</p>
                  </div>
                  <button 
                    onClick={() => addProduct(product)}
                    className="mt-2 flex items-center justify-center gap-2 bg-primary text-white hover:bg-primary/90 transition-all py-1.5 rounded-lg text-[10px] sm:text-xs font-bold"
                  >
                    <Plus size={14} /> Agregar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Visualización del Combo */}
        <div className="lg:w-[350px] xl:w-[400px]">
          <div className="bg-surface rounded-3xl p-6 sm:p-8 shadow-2xl border border-gray-100 sticky top-20 sm:top-24">
            <div className="flex justify-between items-center mb-6 sm:mb-8">
              <h2 className="text-xl sm:text-2xl font-akshar text-text-main">Tu Selección</h2>
              {selectedProducts.length > 0 && (
                <button onClick={clearCombo} className="text-red-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-full transition-colors">
                  <Trash2 className="w-[18px] h-[18px] sm:w-[20px] sm:h-[20px]" />
                </button>
              )}
            </div>

            <div className="min-h-[200px] lg:min-h-[350px] mb-6 sm:mb-8 space-y-3 sm:space-y-4">
              {selectedProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[200px] lg:h-[350px] text-gray-400 border-2 border-dashed border-gray-100 rounded-3xl p-4 sm:p-6 text-center">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                    <ShoppingBag className="w-[24px] h-[24px] sm:w-[32px] sm:h-[32px] opacity-20" />
                  </div>
                  <p className="text-xs sm:text-sm font-medium">Agrega productos para comenzar</p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4 max-h-[300px] lg:max-h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                  {selectedProducts.map((item, index) => (
                    <div key={`${item.id}-${index}`} className="flex items-center justify-between bg-bg-main p-2 sm:p-3 rounded-2xl animate-in fade-in slide-in-from-right-4 duration-300 border border-gray-100">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-lg p-1 border border-gray-50 flex-shrink-0">
                          <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[11px] sm:text-[13px] leading-tight truncate">{item.name}</p>
                          <p className="text-primary font-black text-[10px] sm:text-xs">${item.price.toFixed(2)}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => removeProduct(item.id)}
                        className="text-gray-300 hover:text-red-500 transition-colors p-1 flex-shrink-0"
                      >
                        <Minus className="w-[14px] h-[14px] sm:w-[16px] sm:h-[16px]" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-gray-100 pt-6 sm:pt-8">
              {qualifyingProductsCount >= 2 && (
                <div className="mb-6 space-y-2">
                  <p className="font-bold text-sm text-text-main mb-3">¡Elige tu beneficio especial!</p>
                  
                  <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${benefit === 'discount_8' ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/50'}`}>
                    <input type="radio" name="benefit" checked={benefit === 'discount_8'} onChange={() => setBenefit('discount_8')} className="text-primary focus:ring-primary h-4 w-4" />
                    <span className="text-sm font-medium">8% de Descuento</span>
                  </label>
                  
                  <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${benefit === 'discount_5_gifts' ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/50'}`}>
                    <input type="radio" name="benefit" checked={benefit === 'discount_5_gifts'} onChange={() => setBenefit('discount_5_gifts')} className="text-primary focus:ring-primary h-4 w-4" />
                    <span className="text-sm font-medium">5% de Descuento + Regalos</span>
                  </label>

                  {qualifyingProductsCount >= 3 && (
                    <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${benefit === 'free_shipping' ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/50'}`}>
                      <input type="radio" name="benefit" checked={benefit === 'free_shipping'} onChange={() => setBenefit('free_shipping')} className="text-primary focus:ring-primary h-4 w-4" />
                      <span className="text-sm font-medium">Envío Gratis</span>
                    </label>
                  )}
                </div>
              )}

              <div className="flex justify-between items-end mb-6 sm:mb-8">
                <div className="flex flex-col">
                  <span className="text-secondary font-bold text-base sm:text-lg">Total a pagar</span>
                  {qualifyingProductsCount >= 2 && benefit !== 'free_shipping' && (
                    <span className="text-gray-400 line-through text-sm">${originalPrice.toFixed(2)}</span>
                  )}
                </div>
                <span className="text-2xl sm:text-4xl font-black text-text-main">${finalPrice.toFixed(2)}</span>
              </div>
              <button 
                onClick={handleConfirm}
                disabled={selectedProducts.length === 0}
                className="w-full bg-primary text-white font-black py-4 sm:py-5 rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary/90 disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 sm:gap-3 text-base sm:text-lg"
              >
                Pedir por WhatsApp
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
