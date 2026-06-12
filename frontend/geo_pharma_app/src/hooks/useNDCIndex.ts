import { useState, useEffect, useCallback } from 'react';

interface ProductIndexEntry {
  hasNDC: boolean;
  hasDIN: boolean;
  ndcCodes: string[];
  dinCodes: string[];
  lastVerified: string;
}

interface NDCIndex {
  generatedAt: string;
  totalProducts: number;
  productsWithNDC: number;
  productsWithDIN: number;
  productsWithEither: number;
  products: Record<string, ProductIndexEntry>;
}

interface UseNDCIndexReturn {
  index: NDCIndex | null;
  isLoading: boolean;
  error: Error | null;
  isInIndex: (productId: string) => boolean;
  getProductCodes: (productId: string) => ProductIndexEntry | null;
  hasNDC: (productId: string) => boolean;
  hasDIN: (productId: string) => boolean;
}

export function useNDCIndex(indexPath: string = '/product-ndc-index.json'): UseNDCIndexReturn {
  const [index, setIndex] = useState<NDCIndex | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const loadIndex = async () => {
      try {
        const response = await fetch(indexPath);
        if (!response.ok) {
          throw new Error(`Failed to load NDC index: ${response.status} ${response.statusText}`);
        }
        const data = await response.json();
        setIndex(data);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error loading NDC index'));
      } finally {
        setIsLoading(false);
      }
    };

    loadIndex();
  }, [indexPath]);

  const isInIndex = useCallback((productId: string): boolean => {
    return index?.products?.[productId] !== undefined;
  }, [index]);

  const getProductCodes = useCallback((productId: string): ProductIndexEntry | null => {
    return index?.products?.[productId] ?? null;
  }, [index]);

  const hasNDC = useCallback((productId: string): boolean => {
    return index?.products?.[productId]?.hasNDC ?? false;
  }, [index]);

  const hasDIN = useCallback((productId: string): boolean => {
    return index?.products?.[productId]?.hasDIN ?? false;
  }, [index]);

  return {
    index,
    isLoading,
    error,
    isInIndex,
    getProductCodes,
    hasNDC,
    hasDIN
  };
}

