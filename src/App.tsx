import { useState } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ModelSelector } from './components/ModelSelector';
import { ImageFilters } from './components/ImageFilters';
import { CanvasEditor } from './components/CanvasEditor';
import { TextToImageGenerator } from './components/TextToImageGenerator';
import { Github, Bot } from 'lucide-react';
import { GoogleGenAI, Part } from '@google/genai';

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  throw new Error('GEMINI_API_KEY is not set');
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// Helper function to convert File to a GoogleGenAI.Part
async function fileToGenerativePart(file: File): Promise<Part> {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: await base64EncodedDataPromise,
      mimeType: file.type,
    },
  };
}

const OUTPUT_FORMATS = ['JPG', 'GIF', 'PNG', 'TIFF', 'BMP'];

type OutputFormat = 'JPG' | 'GIF' | 'PNG' | 'TIFF' | 'BMP';

type Tab = 'combine' | 'edit' | 'generate';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('combine');
  const [files, setFiles] = useState<File[]>([]);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('PNG');
  const [isLoading, setIsLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>('gemini-2.5-flash-image');
  const [selectedFilter, setSelectedFilter] = useState<string>('none');

  const handleCombine = async () => {
    if (files.length < 2) {
      alert('Please upload at least two images to combine.');
      return;
    }
    setIsLoading(true);
    setResultImage(null);

    try {
      const imageParts = await Promise.all(files.map(fileToGenerativePart));

      const prompt = `You are an expert at creatively blending images. Combine the following ${files.length} images into a single, cohesive, and visually appealing image. The output format should be ${outputFormat}.`;

      const result = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [ ...imageParts, { text: prompt }] },
      });

      const { candidates } = result;
      if (candidates && candidates.length > 0) {
        const imagePart = candidates[0].content.parts.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
          const { mimeType, data } = imagePart.inlineData;
          setResultImage(`data:${mimeType};base64,${data}`);
        } else {
          throw new Error('Did not receive an image back from the API.');
        }
      } else {
        throw new Error('No candidates returned from the API.');
      }

    } catch (error) {
      console.error('Error combining images:', error);
      alert('An error occurred while combining the images. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Bot className="h-7 w-7 text-gray-800" />
            <h1 className="text-xl font-semibold tracking-tight">AI Image Combiner</h1>
          </div>
          <a
            href="https://github.com/your-repo/ai-image-combiner" // Replace with your actual repo URL
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
          >
            <Github className="h-4 w-4" />
            <span>Source</span>
          </a>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 md:py-12">
        <div className="mx-auto max-w-5xl">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex justify-center space-x-8" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('combine')}
                className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${
                  activeTab === 'combine' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }`}
              >
                Combine
              </button>
              <button
                onClick={() => setActiveTab('edit')}
                className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${
                  activeTab === 'edit' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }`}
              >
                Redesign & Retouch
              </button>
              <button
                onClick={() => setActiveTab('generate')}
                className={`whitespace-nowrap border-b-2 px-1 py-4 text-sm font-medium ${
                  activeTab === 'generate' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }`}
              >
                Generate
              </button>
            </nav>
          </div>

          <div className="mt-10">
            {activeTab === 'combine' && (
              <div>
                <div className="text-center">
                  <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Combine Your Images with AI</h2>
                  <p className="mt-3 text-lg text-gray-600">Upload two or more images and let our AI merge them into a unique creation.</p>
                </div>
                <div className="mt-10 rounded-xl border border-gray-200 bg-white shadow-sm">
                  <div className="p-6">
                    <ImageUploader onFilesSelected={setFiles} />
                  </div>
                  <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-200 bg-gray-50/50 p-6 sm:flex-row">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-gray-700">Output Format:</span>
                      <div className="flex items-center gap-2">
                        {OUTPUT_FORMATS.map((format) => (
                          <button
                            key={format}
                            onClick={() => setOutputFormat(format as OutputFormat)}
                            className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                              outputFormat === format
                                ? 'bg-gray-900 text-white'
                                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
                            }`}
                          >
                            {format}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={handleCombine}
                      disabled={files.length < 2 || isLoading}
                      className="w-full rounded-md bg-gray-900 px-6 py-2.5 text-base font-semibold text-white shadow-sm hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      {isLoading ? 'Combining...' : 'Combine Images'}
                    </button>
                  </div>
                </div>
                {resultImage && (
                  <div className="mt-10">
                    <h3 className="text-center text-2xl font-bold">Your Combined Image</h3>
                    <div className="mt-4 overflow-hidden rounded-xl border border-gray-200">
                      <img src={resultImage} alt="Combined result" className="w-full" />
                    </div>
                    <div className="mt-4 text-center">
                      <a
                        href={resultImage}
                        download={`combined-image.${outputFormat.toLowerCase()}`}
                        className="inline-flex items-center gap-2 rounded-md bg-gray-900 px-6 py-2.5 text-base font-semibold text-white shadow-sm hover:bg-gray-800"
                      >
                        Download Image
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'edit' && (
              <div>
                <div className="text-center">
                  <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">AI Image Redesign & Retouch</h2>
                  <p className="mt-3 text-lg text-gray-600">Use AI to add objects, retouch, or upscale your images.</p>
                </div>
                <div className="mt-8">
                  <CanvasEditor ai={ai} selectedModel={selectedModel} />
                  <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
                    <div>
                      <h3 className="text-lg font-medium">AI Model</h3>
                      <ModelSelector selectedModel={selectedModel} onModelSelect={setSelectedModel} />
                    </div>
                    <div>
                      <h3 className="text-lg font-medium">Filters & Color-Grading</h3>
                      <ImageFilters selectedFilter={selectedFilter} onFilterSelect={setSelectedFilter} />
                    </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'generate' && (
              <div>
                <div className="text-center">
                  <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Adobe Firefly-Inspired Generation</h2>
                  <p className="mt-3 text-lg text-gray-600">Generate images from text with powerful style presets.</p>
                </div>
                <div className="mt-10">
                  <TextToImageGenerator />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-sm text-gray-500">
        <p>Open-Sourced & 100% Legalized. Built with AI.</p>
      </footer>
    </div>
  );
}
