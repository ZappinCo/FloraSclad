
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router';

export function BackButton() {
    const navigate = useNavigate();
    return (
        <button
            type="button"
            onClick={() => navigate(-1)}
            className="button button-ghost px-2.5"
            aria-label="Назад"
        >
            <ChevronLeft className="h-10 w-10  text-brand" />
        </button>
    );
}