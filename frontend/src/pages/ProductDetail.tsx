import { useParams, Link } from 'react-router-dom';
import { products } from '../data/products';
import { ChevronLeft, ShoppingBag } from 'lucide-react';

export const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const product = products.find((p) => p.id === id);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl mb-4">Producto no encontrado</h1>
        <Link to="/" className="text-primary hover:underline">Volver al catálogo</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link to="/" className="inline-flex items-center text-secondary hover:text-primary mb-8 transition-colors">
        <ChevronLeft size={20} /> Volver al catálogo
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 bg-surface rounded-3xl p-8 shadow-sm">
        <div className="aspect-square rounded-2xl overflow-hidden bg-gray-100">
          <img 
            src={product.image} 
            alt={product.name} 
            className="w-full h-full object-contain"
          />
        </div>

        <div className="flex flex-col justify-center">
          <span className="text-sm font-bold uppercase tracking-widest text-primary mb-2">
            {product.category.replace('-', ' ')}
          </span>
          <h1 className="text-4xl md:text-5xl mb-6">{product.name}</h1>
          <p className="text-xl text-secondary mb-8 leading-relaxed">
            {product.description}
          </p>
          
          <div className="flex items-center gap-8 mb-10">
            <span className="text-4xl font-bold text-text-main">
              ${product.price.toFixed(2)}
            </span>
            <div className="h-10 w-[1px] bg-gray-200"></div>
            <span className="text-green-600 font-semibold">En Stock</span>
          </div>

          <button 
            onClick={() => window.open(`https://wa.me/593999984883?text=Hola,%20estoy%20interesado%20en%20comprar%20el%20producto:%20${encodeURIComponent(product.name)}.%20Precio:%20$${product.price.toFixed(2)}`, '_blank')}
            className="flex items-center justify-center gap-3 bg-primary text-white text-xl font-bold py-5 px-10 rounded-2xl hover:bg-primary/90 transition-all transform hover:scale-[1.02] shadow-lg"
          >
            <ShoppingBag size={24} /> Pedir por WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
};
