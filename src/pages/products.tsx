import { useState } from 'react';
import { NextPage } from 'next';
import ProductCard from '@/components/shop/ProductCard';
import { useProducts } from "@/hooks/useProducts";
import { Product } from '@/types/admin';
import { addToCart } from "@/lib/cart";

const ProductsPage: NextPage = () => {
  // Pagination setup
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 8;
  const { products } = useProducts();

  const totalPages = Math.max(1, Math.ceil(products.length / productsPerPage));

  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts: Product[] = products.slice(indexOfFirstProduct, indexOfLastProduct);

  // Handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  return (
    <div className="products-page">
      <h1 className="beautiful-title">All Products</h1>

      {/* Product Grid */}
      <div className="product-grid">
        {currentProducts.map((product) => (
          <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
        ))}
      </div>

      {/* Pagination Controls */}
      <div className="pagination">
        <button onClick={handlePrevPage} disabled={currentPage === 1}>
          Previous
        </button>
        <span>
          Page {currentPage} of {totalPages}
        </span>
        <button onClick={handleNextPage} disabled={currentPage === totalPages}>
          Next
        </button>
      </div>
    </div>
  );
};

export default ProductsPage;
