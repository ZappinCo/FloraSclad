import { useNavigate } from 'react-router';
import { BackButton } from '../components/BackButton';
import { ProductForm } from '../components/ProductForm';
import { createProduct } from '../api/products';

export function AddGoodPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-8 flex flex-row items-start gap-4">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Новый товар</h1>
          <p className="text-body-md text-text-secondary mt-1">
            Добавьте новый товар для склада
          </p>
        </div>
      </header>

      <ProductForm
        mode="create"
        onSave={(dto) => createProduct(dto as any)}
        onSuccess={(product) => navigate(`/storage?created=${product.id}`)}
      />
    </div>
  );
}