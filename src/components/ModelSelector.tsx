import { useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '../lib/utils';
import { AI_MODELS } from '../constants';

interface ModelSelectorProps {
  selectedModel: string;
  onModelSelect: (modelId: string) => void;
}

export function ModelSelector({ selectedModel, onModelSelect }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const selectedModelData = AI_MODELS.find((m) => m.id === selectedModel);

  return (
    <div className="relative w-full sm:w-64">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <div className="flex items-center gap-2">
          {selectedModelData && <img src={selectedModelData.thumbnail} alt={selectedModelData.name} className="h-5 w-5 rounded-sm" />}
          <span>{selectedModelData?.name || 'Select a model'}</span>
        </div>
        <ChevronsUpDown className="h-4 w-4 opacity-50" />
      </button>
      {isOpen && (
        <div className="absolute z-10 mt-1 w-full rounded-md border bg-white shadow-lg">
          <div className="grid grid-cols-3 gap-1 p-2">
            {AI_MODELS.map((model) => (
              <button
                key={model.id}
                onClick={() => {
                  onModelSelect(model.id);
                  setIsOpen(false);
                }}
                className={cn(
                  'flex flex-col items-center justify-center rounded-md p-2 text-center text-xs font-medium hover:bg-gray-100',
                  { 'bg-gray-100 ring-2 ring-gray-900': selectedModel === model.id }
                )}
              >
                <img src={model.thumbnail} alt={model.name} className="h-14 w-14 rounded-md" />
                <span className="mt-1.5 block truncate">{model.name}</span>
                {selectedModel === model.id && <Check className="absolute top-1 right-1 h-4 w-4 text-gray-900" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
