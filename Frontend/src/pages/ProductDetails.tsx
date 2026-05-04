import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

import { Product, Review } from '../types';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { Star, ArrowLeft, Heart, MessageSquare, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'motion/react';

import {
  getProductDiscount,
  getDiscountedPrice,
  formatDiscountLabel,
} from '../utils/discountUtils';
import { fetchProductById, fetchProducts } from '../services/storefrontApi';
import {
  fetchProductReviews,
  fetchReviewEligibility,
  submitProductReview,
} from '../services/reviewsApi';

const ProductDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [similarProducts, setSimilarProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Description');
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const [isZoomed, setIsZoomed] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const { addToCart, availableDiscounts, categories } = useCart();
  const { user } = useAuth();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const navigate = useNavigate();

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPos({ x, y });
  };

  const productDiscount = product
    ? getProductDiscount(product, availableDiscounts, categories)
    : null;

  const discountedPrice = product
    ? getDiscountedPrice(product, productDiscount)
    : 0;

  useEffect(() => {
    let active = true;

    const fetchProduct = async () => {
      if (!id) {
        if (active) {
          setLoading(false);
        }
        return;
      }

      setLoading(true);

      try {
        const productData = await fetchProductById(id);
        if (!active) return;

        setProduct(productData);
        setSelectedImageIndex(0);
        setQuantity(1);
        setSelectedSize(
          productData.sizes && productData.sizes.length > 0
            ? productData.sizes[0].size
            : ''
        );

        try {
          const [reviewList, similarList, eligibility] = await Promise.all([
            fetchProductReviews(id),
            fetchProducts({
              category: productData.category,
              exclude: id,
              limit: 5,
            }),
            user
              ? fetchReviewEligibility(id)
              : Promise.resolve({ hasPurchased: false, hasReviewed: false }),
          ]);

          if (!active) return;

          setReviews(reviewList);
          setSimilarProducts(similarList.slice(0, 4));
          setHasPurchased(user ? !!eligibility.hasPurchased : false);
        } catch (error) {
          console.error(`Error fetching supplementary product data for ${id}:`, error);

          if (!active) return;
          setReviews([]);
          setSimilarProducts([]);
          setHasPurchased(false);
        }
      } catch (error) {
        console.error(`Error fetching product details for ${id}:`, error);

        if (!active) return;
        setProduct(null);
        setSimilarProducts([]);
        setReviews([]);
        setHasPurchased(false);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void fetchProduct();

    return () => {
      active = false;
    };
  }, [id, user?.uid]);

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('Please login to leave a review');
      return;
    }

    if (!id) return;

    try {
      const result = await submitProductReview(id, {
        rating: newReview.rating,
        comment: newReview.comment,
      });

      setReviews((prev) => [result.review, ...prev]);
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              rating: result.productStats.rating,
              numReviews: result.productStats.numReviews,
            }
          : prev
      );
      setNewReview({ rating: 5, comment: '' });
      toast.success('Review submitted successfully');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit review');
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;

    if (product.sizes && product.sizes.length > 0 && !selectedSize) {
      toast.error('Please select a size');
      return;
    }

    const added = await addToCart(product, quantity, selectedSize);
    if (added) {
      toast.success(`Added ${quantity} to cart`);
    }
  };

  const handleBuyNow = () => {
    if (!product) return;

    if (product.sizes && product.sizes.length > 0 && !selectedSize) {
      toast.error('Please select a size');
      return;
    }

    navigate(`/buy-now/${product.id}?qty=${quantity}${selectedSize ? `&size=${selectedSize}` : ''}`);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-50">
        <div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-50 text-black">
        Product not found.
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="flex justify-between items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-3 bg-white rounded-full shadow-sm hover:bg-zinc-100 transition-colors shrink-0"
          aria-label="Go back"
        >
          <ArrowLeft size={20} />
        </button>

        <h1 className="text-xl font-bold tracking-tight text-center line-clamp-1">
          {product.name}
        </h1>

        <button
          onClick={() => toggleWishlist(product.id)}
          className={`p-3 bg-white rounded-full shadow-sm transition-all duration-300 shrink-0 ${
            isInWishlist(product.id) ? 'text-red-500' : 'hover:bg-zinc-100'
          }`}
          aria-label={isInWishlist(product.id) ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={20} fill={isInWishlist(product.id) ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Product Image & Price */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative aspect-square bg-white rounded-[3rem] shadow-sm border border-zinc-100 p-4 sm:p-8 md:p-12 flex items-center justify-center overflow-hidden cursor-zoom-in"
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsZoomed(true)}
        onMouseLeave={() => setIsZoomed(false)}
      >
        <img
          src={product.images[selectedImageIndex] || 'https://picsum.photos/seed/minimal/800/800'}
          alt={product.name}
          className="w-full h-full object-contain transition-transform duration-200 ease-out"
          style={{
            transform: isZoomed ? 'scale(2.5)' : 'scale(1)',
            transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
          }}
          referrerPolicy="no-referrer"
        />

        <div className="absolute top-4 right-4 sm:top-8 sm:right-8 flex flex-col items-end gap-2">
          {productDiscount && (
            <div className="bg-emerald-500 text-white px-4 py-1.5 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-lg">
              {formatDiscountLabel(productDiscount)}
            </div>
          )}

          <div className="bg-black text-white px-4 sm:px-6 py-3 rounded-2xl font-bold text-base sm:text-lg shadow-lg flex items-center gap-3">
            <span>TK {discountedPrice.toLocaleString()}</span>
            {productDiscount && (
              <span className="text-zinc-400 text-sm line-through font-normal">
                TK {product.price.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {product.images.length > 1 && (
          <div className="absolute bottom-8 left-0 right-0 flex justify-center space-x-2">
            {product.images.map((_, i) => (
              <button
                key={i}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIndex(i);
                }}
                className={`h-2 rounded-full transition-all ${
                  i === selectedImageIndex ? 'bg-black w-6' : 'bg-zinc-300 w-2'
                }`}
                aria-label={`View image ${i + 1}`}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Tabs */}
      <div className="space-y-8">
        <div className="flex justify-between border-b border-zinc-100 gap-4 overflow-x-auto">
          {['Description', 'Suggested Use', 'Benefits'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 text-sm font-bold transition-all relative whitespace-nowrap ${
                activeTab === tab ? 'text-black' : 'text-zinc-400'
              }`}
            >
              {tab}
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-1 bg-black rounded-full"
                />
              )}
            </button>
          ))}
        </div>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-zinc-500 leading-relaxed"
        >
          {activeTab === 'Description' && (
            <p>
              {product.description ||
                'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.'}
            </p>
          )}

          {activeTab === 'Suggested Use' && (
            <p>
              Apply a small amount to clean, dry skin twice daily. Massage gently until
              fully absorbed. For best results, use consistently as part of your daily
              skincare routine.
            </p>
          )}

          {activeTab === 'Benefits' && (
            <ul className="list-disc list-inside space-y-2">
              <li>Deeply hydrates and nourishes the skin</li>
              <li>Reduces the appearance of fine lines and wrinkles</li>
              <li>Improves skin elasticity and firmness</li>
              <li>Provides long-lasting moisture barrier</li>
            </ul>
          )}
        </motion.div>
      </div>

      {/* Size Selector */}
      {product.sizes && product.sizes.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center gap-4">
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              Select Size
            </span>
            <span className="text-[10px] font-bold text-zinc-400">
              {product.sizes.find((s) => s.size === selectedSize)?.stock || 0} in stock
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            {product.sizes.map((sizeObj) => (
              <button
                key={sizeObj.size}
                onClick={() => setSelectedSize(sizeObj.size)}
                disabled={sizeObj.stock === 0}
                className={`px-6 py-3 rounded-xl text-sm font-bold transition-all border ${
                  selectedSize === sizeObj.size
                    ? 'bg-black text-white border-black shadow-lg shadow-zinc-200'
                    : sizeObj.stock === 0
                    ? 'bg-zinc-50 text-zinc-300 border-zinc-100 cursor-not-allowed'
                    : 'bg-white text-zinc-400 border-zinc-100 hover:border-black hover:text-black'
                }`}
              >
                {sizeObj.size}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quantity Selector */}
      <div className="flex items-center space-x-6">
        <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
          Quantity
        </span>
        <div className="flex items-center space-x-4 bg-white rounded-2xl border border-zinc-100 p-2">
          <button
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-zinc-50 transition-colors font-bold"
            aria-label="Decrease quantity"
          >
            -
          </button>
          <span className="w-8 text-center font-bold">{quantity}</span>
          <button
            onClick={() => setQuantity(quantity + 1)}
            className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-zinc-50 transition-colors font-bold"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>

      {/* Order Buttons */}
      <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={handleAddToCart}
          className="minimal-button py-6 text-lg bg-zinc-100 text-black hover:bg-zinc-200"
        >
          Add to Cart
        </button>

        <button
          onClick={handleBuyNow}
          className="minimal-button py-6 text-lg"
        >
          Buy Now
        </button>
      </div>

      {/* Reviews Section */}
      <section className="pt-12 border-t border-zinc-100 space-y-8">
        <div className="flex justify-between items-center gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Client Reviews</h2>
          <div className="flex items-center space-x-2 shrink-0">
            <Star size={18} className="fill-black text-black" />
            <span className="font-bold">{product.rating.toFixed(1)}</span>
            <span className="text-zinc-400 text-sm">({product.numReviews})</span>
          </div>
        </div>

        {user && !hasPurchased && (
          <div className="p-8 bg-zinc-50 rounded-3xl border border-zinc-100 text-center space-y-2">
            <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">
              Only verified buyers can leave a review.
            </p>
            <p className="text-xs text-zinc-400">
              Purchase this product to share your experience with others.
            </p>
          </div>
        )}

        {user && hasPurchased && (
          <form onSubmit={handleAddReview} className="minimal-card p-8 space-y-6 bg-zinc-50 border-none">
            <h3 className="text-lg font-bold">Write a Review</h3>

            <div className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setNewReview({ ...newReview, rating: star })}
                  className={star <= newReview.rating ? 'text-black' : 'text-zinc-200'}
                  aria-label={`Rate ${star} star`}
                >
                  <Star size={24} className={star <= newReview.rating ? 'fill-black' : ''} />
                </button>
              ))}
            </div>

            <textarea
              className="minimal-input w-full h-32 resize-none bg-white"
              placeholder="Share your experience..."
              value={newReview.comment}
              onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
              required
            />

            <button type="submit" className="minimal-button w-full">
              Submit Review
            </button>
          </form>
        )}

        <div className="space-y-6">
          {reviews.length > 0 ? (
            reviews.map((review) => (
              <div key={review.id} className="minimal-card p-8 bg-white">
                <div className="flex justify-between items-start mb-4 gap-4">
                  <div className="space-y-1">
                    <h4 className="font-bold">{review.userName}</h4>
                    <div className="flex items-center space-x-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={12}
                          className={i < review.rating ? 'fill-black text-black' : 'text-zinc-200'}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-zinc-400 text-xs font-bold uppercase tracking-widest shrink-0">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-zinc-500 leading-relaxed">{review.comment}</p>
              </div>
            ))
          ) : (
            <div className="text-center py-12 bg-white rounded-[2rem] border border-zinc-100">
              <MessageSquare size={48} className="mx-auto text-zinc-200 mb-4" />
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs">
                No reviews yet.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Similar Products Section */}
      {similarProducts.length > 0 && (
        <section className="pt-12 border-t border-zinc-100 space-y-8">
          <div className="flex justify-between items-end gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Similar Products</h2>
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-[10px] mt-2">
                You might also like these
              </p>
            </div>

            <Link
              to={`/shop?category=${product.category}`}
              className="text-sm font-bold text-zinc-500 hover:text-black transition-colors flex items-center space-x-2 shrink-0"
            >
              <span>View All</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetails;