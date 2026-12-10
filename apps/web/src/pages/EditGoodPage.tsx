import { useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { ProductForm } from '../components/ProductForm';
import { fetchProduct, updateProduct } from '../api/products';
import type { UpdateProductDto } from '@flora/shared';

export function EditGoodPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);

  const {
    data: item,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => fetchProduct(productId),
    enabled: Number.isFinite(productId) && productId > 0,
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center p-5">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-r-transparent" />
      </main>
    );
  }

  if (isError || !item) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 p-5 pt-20">
        <AlertTriangle className="h-12 w-12 text-danger" />
        <p className="text-body-lg text-text-primary">Товар не найден</p>
        <p className="text-body-sm text-text-secondary">
          {error instanceof Error ? error.message : 'Возможно, он был удалён'}
        </p>
        <button
          onClick={() => navigate('/storage')}
          className="button button-primary mt-2"
        >
          На склад
        </button>
      </main>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-8 flex flex-row items-start gap-4">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Редактирование</h1>
          <p className="text-body-md text-text-secondary mt-1">{item.name}</p>
        </div>
      </header>

      <ProductForm
        mode="edit"
        initial={item}
        onSave={(dto) => updateProduct(item.id, dto as UpdateProductDto)}
        onSuccess={() => navigate(`/detailgood/${item.id}`)}
      />
    </div>
  );
}