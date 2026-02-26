import 'react-responsive-carousel/lib/styles/carousel.min.css';
import { Carousel } from 'react-responsive-carousel';
import { IMAGE_FILTERS } from '../constants';
import { cn } from '../lib/utils';

interface ImageFiltersProps {
  selectedFilter: string;
  onFilterSelect: (filterId: string) => void;
}

export function ImageFilters({ selectedFilter, onFilterSelect }: ImageFiltersProps) {
  return (
    <div className="w-full">
      <Carousel
        showThumbs={false}
        showStatus={false}
        showIndicators={false}
        centerMode
        centerSlidePercentage={25}
        infiniteLoop
        className="-mx-2"
      >
        {IMAGE_FILTERS.map((filter) => (
          <div key={filter.id} className="px-2">
            <button
              onClick={() => onFilterSelect(filter.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-lg border p-2 transition-all',
                {
                  'border-gray-900 ring-2 ring-gray-900': selectedFilter === filter.id,
                  'border-gray-200 bg-white hover:border-gray-400': selectedFilter !== filter.id,
                }
              )}
            >
              <img src={filter.preview} alt={filter.name} className="h-24 w-24 rounded-md object-cover" />
              <span className="text-xs font-medium text-gray-700">{filter.name}</span>
            </button>
          </div>
        ))}
      </Carousel>
    </div>
  );
}
