import { Review } from '../types';
import { apiRequest } from './api';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface ReviewsResponseData {
  reviews: Review[];
}

interface ReviewEligibility {
  hasPurchased: boolean;
  hasReviewed: boolean;
}

interface ReviewEligibilityResponseData {
  eligibility: ReviewEligibility;
}

interface ReviewSubmitResponseData {
  review: Review;
  productStats: {
    rating: number;
    numReviews: number;
  };
}

export async function fetchProductReviews(productId: string) {
  const response = await apiRequest<ApiResponse<ReviewsResponseData>>(`/products/${productId}/reviews`);
  return response.data.reviews || [];
}

export async function fetchReviewEligibility(productId: string) {
  const response = await apiRequest<ApiResponse<ReviewEligibilityResponseData>>(`/products/${productId}/review-eligibility`);
  return response.data.eligibility;
}

export async function submitProductReview(productId: string, payload: { rating: number; comment: string }) {
  const response = await apiRequest<ApiResponse<ReviewSubmitResponseData>>(`/products/${productId}/reviews`, {
    method: 'POST',
    body: {
      rating: payload.rating,
      comment: payload.comment,
    },
  });

  return response.data;
}