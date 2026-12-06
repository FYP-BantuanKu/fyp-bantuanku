import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

type AsyncCollectionOptions<T> = {
  fetchItems: () => Promise<T[]>;
  errorMessage: string;
  allowConcurrentMutations?: boolean;
  normalizeItems?: (items: T[]) => T[];
  onLoaded?: (
      items: T[],
      isCurrentRequest: () => boolean
  ) => Promise<void>;
};

type CollectionMutation = {
  isCurrentLifecycle: () => boolean;
  finish: () => void;
};

export type UseAsyncCollectionReturn<T> = {
  items: T[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  getItems: () => T[];
  updateItems: (updater: (previous: T[]) => T[]) => void;
  isItemLoading: (itemId: string) => boolean;
  canMutate: (itemId: string) => boolean;
  beginMutation: (itemId: string) => CollectionMutation | null;
  refreshItems: () => Promise<void>;
};

export function useAsyncCollection<T>({
    fetchItems,
    errorMessage,
    allowConcurrentMutations = false,
    normalizeItems,
    onLoaded
}: AsyncCollectionOptions<T>): UseAsyncCollectionReturn<T> {
  const [items, setItems] = useState<T[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [pendingItemIds, setPendingItemIds] = useState<Set<string>>(new Set());

  const itemsRef = useRef<T[]>([]);
  const pendingItemIdsRef = useRef<Set<string>>(new Set());

  const loadingRef = useRef(false);
  const hasLoadedRef = useRef(false);
  const requestIdRef = useRef(0);
  const lifecycleRef = useRef(0);
  const mountedRef = useRef(false);

  // Retrieve the latest collection
  const getItems = useCallback((): T[] => {
    return itemsRef.current;
  }, []);

  // Synchronize collection state
  const updateItems = useCallback((
      updater: (previous: T[]) => T[]
  ) => {
    const result = updater(itemsRef.current);
    const updated = normalizeItems
        ? normalizeItems(result)
        : result;

    itemsRef.current = updated;
    setItems(updated);
  }, [normalizeItems]);

  // Retrieve collection items
  const loadItems = useCallback(async (
      refresh = false
  ): Promise<void> => {
    if (
        !mountedRef.current ||
        loadingRef.current ||
        pendingItemIdsRef.current.size > 0
    ) {
      return;
    }

    const requestId = ++requestIdRef.current;

    loadingRef.current = true;
    setError(null);

    if (refresh && hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    const isCurrentRequest = () =>
        mountedRef.current &&
        requestId === requestIdRef.current;

    try {
      const result = await fetchItems();

      if (!isCurrentRequest()) {
        return;
      }

      updateItems(() => result);

      hasLoadedRef.current = true;
      setHasLoaded(true);

      if (onLoaded) {
        await onLoaded(itemsRef.current, isCurrentRequest);
      }
    } catch (error) {
      if (!isCurrentRequest()) {
        return;
      }

      const message =
          error instanceof Error
              ? error.message
              : errorMessage;

      setError(message);

      if (__DEV__) {
        console.error(errorMessage, error);
      }
    } finally {
      if (isCurrentRequest()) {
        loadingRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [
    fetchItems,
    errorMessage,
    updateItems,
    onLoaded,
  ]);

  // Load collection items when the hook mounts
  useEffect(() => {
    mountedRef.current = true;

    void loadItems();

    return () => {
      mountedRef.current = false;

      requestIdRef.current += 1;
      lifecycleRef.current += 1;

      loadingRef.current = false;
      pendingItemIdsRef.current.clear();
    };
  }, [loadItems]);

  // Refresh collection items
  const refreshItems = useCallback(
      async (): Promise<void> => {
        await loadItems(true);
      },
      [loadItems]
  );

  // Check whether an item is being updated
  const isItemLoading = useCallback((
      itemId: string
  ): boolean => {
    return pendingItemIds.has(itemId);
  }, [pendingItemIds]);

  // Check whether a mutation is allowed
  const canMutate = useCallback((
      itemId: string
  ): boolean => {
    if (
        !mountedRef.current ||
        !hasLoadedRef.current ||
        loadingRef.current ||
        pendingItemIdsRef.current.has(itemId)
    ) {
      return false;
    }

    return (
        allowConcurrentMutations ||
        pendingItemIdsRef.current.size === 0
    );
  }, [allowConcurrentMutations]);

  // Begin a collection mutation
  const beginMutation = useCallback((
      itemId: string
  ): CollectionMutation | null => {
    if (!canMutate(itemId)) {
      return null;
    }

    const lifecycleId = lifecycleRef.current;

    pendingItemIdsRef.current.add(itemId);

    setPendingItemIds(
        new Set(pendingItemIdsRef.current)
    );

    const isCurrentLifecycle = () =>
        mountedRef.current &&
        lifecycleId === lifecycleRef.current;

    let finished = false;

    // Finish the collection mutation
    const finish = () => {
      if (finished) {
        return;
      }

      finished = true;

      if (!isCurrentLifecycle()) {
        return;
      }

      pendingItemIdsRef.current.delete(itemId);

      setPendingItemIds(
          new Set(pendingItemIdsRef.current)
      );
    };

    return {
      isCurrentLifecycle,
      finish,
    };
  }, [canMutate]);

  return {
    items,
    loading,
    refreshing,
    error,
    hasLoaded,
    getItems,
    updateItems,
    isItemLoading,
    canMutate,
    beginMutation,
    refreshItems,
  };
}
