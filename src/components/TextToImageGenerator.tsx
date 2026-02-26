import { useState } from 'react';
import { FIREFLY_PRESETS } from '../constants';
import { Wand2 } from 'lucide-react';

export function TextToImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('none');
  const [enhance, setEnhance] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);

  const handleGenerate = async () => {
    if (!prompt) {
      alert('Please enter a prompt.');
      return;
    }
    // AI generation logic will go here
    console.log('Generating images...', { prompt, selectedPreset, enhance });
    setIsLoading(true);
    // Mock generation
    setTimeout(() => {
      setGeneratedImages([
        'https://picsum.photos/seed/gen1/512/512',
        'https://picsum.photos/seed/gen2/512/512',
        'https://picsum.photos/seed/gen3/512/512',
        'https://picsum.photos/seed/gen4/512/512',
      ]);
      setIsLoading(false);
    }, 2000);
  };

  return (
    <div className="space-y-8">
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="md:col-span-2">
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-700">Prompt</label>
            <textarea
              id="prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-gray-900 focus:ring-gray-900 sm:text-sm"
              placeholder="A futuristic cityscape at sunset, with flying cars and neon signs..."
            />
          </div>
          <div>
            <label htmlFor="preset" className="block text-sm font-medium text-gray-700">Style Preset</label>
            <select
              id="preset"
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-gray-900 focus:outline-none focus:ring-gray-900 sm:text-sm"
            >
              {FIREFLY_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>{preset.name}</option>
              ))}
            </select>
            <div className="mt-4 flex items-center">
              <input
                id="enhance"
                type="checkbox"
                checked={enhance}
                onChange={(e) => setEnhance(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
              />
              <label htmlFor="enhance" className="ml-2 block text-sm text-gray-900">Enhance Image</label>
            </div>
          </div>
        </div>
        <div className="mt-6 text-right">
          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-md bg-gray-900 px-6 py-2.5 text-base font-semibold text-white shadow-sm hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Wand2 className="h-5 w-5" />
            {isLoading ? 'Generating...' : 'Generate'}
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="text-center">
          <p>Generating your images... this may take a moment.</p>
        </div>
      )}

      {generatedImages.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold">Your Generated Images</h3>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {generatedImages.map((src, index) => (
              <div key={index} className="overflow-hidden rounded-lg border">
                <img src={src} alt={`Generated image ${index + 1}`} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
