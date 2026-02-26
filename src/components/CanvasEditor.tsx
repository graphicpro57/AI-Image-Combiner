import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Image as KonvaImage, Line } from 'react-konva';
import Konva from 'konva';
import { GoogleGenAI } from '@google/genai';
import { Brush, Eraser, Download, Upload, Wand2, Sparkles, ZoomIn, Shuffle, RectangleHorizontal, RectangleVertical, Ratio } from 'lucide-react';

const BRUSH_SIZES = { small: 5, medium: 15, large: 30 };

interface CanvasEditorProps {
  ai: GoogleGenAI;
  selectedModel: string;
}

export function CanvasEditor({ ai, selectedModel }: CanvasEditorProps) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 512, height: 512 });
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES.medium);
  const [lines, setLines] = useState<any[]>([]);
  const [objectPrompt, setObjectPrompt] = useState('');
  const [orientation, setOrientation] = useState<'original' | 'portrait' | 'landscape'>('original');
  const [tool, setTool] = useState<'brush' | 'eraser'>('brush');
  const [isLoading, setIsLoading] = useState(false);
  const isDrawing = useRef(false);
  const stageRef = useRef<Konva.Stage>(null);
  const maskContainerRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const url = URL.createObjectURL(e.target.files[0]);
      const img = new window.Image();
      img.src = url;
      img.onload = () => {
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 600;
        let { width, height } = img;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        setDimensions({ width, height });
        setImage(img);
        setLines([]);
        setOrientation('original');
      };
    }
  };

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    isDrawing.current = true;
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;
    setLines([...lines, { tool, points: [pos.x, pos.y], brushSize }]);
  };

  const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!isDrawing.current) return;
    const stage = e.target.getStage();
    const point = stage?.getPointerPosition();
    if (!point) return;
    let lastLine = lines[lines.length - 1];
    lastLine.points = lastLine.points.concat([point.x, point.y]);
    lines.splice(lines.length - 1, 1, lastLine);
    setLines(lines.concat());
  };

  const handleMouseUp = () => {
    isDrawing.current = false;
  };

  const handleOrientationChange = (newOrientation: 'original' | 'portrait' | 'landscape') => {
    if (!image) return;

    let { width, height } = image;
    const MAX_WIDTH = 800;
    const MAX_HEIGHT = 600;

    if (newOrientation === 'original') {
      if (width > height) {
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
      } else {
        if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height;
          height = MAX_HEIGHT;
        }
      }
    } else if (newOrientation === 'portrait') {
      width = MAX_HEIGHT * (9 / 16);
      height = MAX_HEIGHT;
    } else { // landscape
      width = MAX_WIDTH;
      height = MAX_WIDTH * (9 / 16);
    }

    setDimensions({ width, height });
    setOrientation(newOrientation);
  };

  const handleAiEdit = async (action: 'add-object' | 'retouch' | 'upscale' | 're-imagine') => {
    if (!image || !stageRef.current) {
      alert('Please upload an image first.');
      return;
    }

    const stage = stageRef.current;
    const imageLayer = stage.findOne('Layer');
    if (!imageLayer) return;

    const imageBase64 = (stage.toDataURL().split(',')[1]);
    const parts: any[] = [];
    let prompt = '';

    const actionsRequiringMask = ['add-object', 'retouch'];

    if (actionsRequiringMask.includes(action) && lines.length === 0) {
      alert('Please use the brush to mark an area for this action.');
      return;
    }

    const basePrompt = 'You are an expert image editor. Your task is to modify the provided image.';
    const maskInstruction = 'The user has provided a mask. The white area of the mask indicates the region of interest for the edit.';

    switch (action) {
      case 'add-object':
        if (!objectPrompt) {
          alert('Please enter a description for the object you want to add.');
          return;
        }
        prompt = `${basePrompt} ${maskInstruction} Add a "${objectPrompt}" into the masked area. Integrate it seamlessly with the surrounding image.`;
        break;
      case 'retouch':
        prompt = `${basePrompt} ${maskInstruction} Retouch the masked area to fix blemishes, improve lighting, and enhance details.`;
        break;
      case 'upscale':
        prompt = `${basePrompt} Upscale the entire image to a higher resolution, enhancing all details.`;
        break;
      case 're-imagine':
        prompt = `${basePrompt} Completely re-imagine the entire image. Create a new, visually distinct but conceptually related image based on the original.`;
        break;
    }

    parts.push({ text: prompt });
    parts.push({ inlineData: { mimeType: 'image/png', data: imageBase64 } });

    if (actionsRequiringMask.includes(action)) {
      if (!maskContainerRef.current) return;
      const maskStage = new Konva.Stage({
        container: maskContainerRef.current,
        width: 512,
        height: 512,
      });
      const maskLayer = new Konva.Layer();
      lines.forEach(line => {
        maskLayer.add(new Konva.Line({
          points: line.points,
          stroke: 'white',
          strokeWidth: line.brushSize,
          lineCap: 'round',
          globalCompositeOperation: line.tool === 'eraser' ? 'destination-out' : 'source-over',
        }));
      });
      maskStage.add(maskLayer);
      const maskBase64 = maskStage.toDataURL().split(',')[1];
      parts.push({ inlineData: { mimeType: 'image/png', data: maskBase64 } });
    }

    setIsLoading(true);
    try {
      const result = await ai.models.generateContent({
        model: selectedModel,
        contents: { parts },
      });

      const { candidates } = result;
      if (candidates && candidates.length > 0) {
        const imagePart = candidates[0].content.parts.find(part => part.inlineData);
        if (imagePart && imagePart.inlineData) {
          const { mimeType, data } = imagePart.inlineData;
          const newImage = new window.Image();
          newImage.src = `data:${mimeType};base64,${data}`;
          newImage.onload = () => {
            setImage(newImage);
            setLines([]);
          };
        } else {
          throw new Error('Did not receive an image back from the API.');
        }
      } else {
        throw new Error('No candidates returned from the API.');
      }
    } catch (error) {
      console.error('Error performing AI edit:', error);
      alert('An error occurred during the AI edit. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full rounded-xl border bg-white shadow-sm">
      <div ref={maskContainerRef} style={{ display: 'none' }} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-2">
        <div className="flex items-center gap-2">
          <label htmlFor="image-upload" className="cursor-pointer rounded-md p-2 hover:bg-gray-100">
            <Upload className="h-5 w-5" />
            <input id="image-upload" type="file" className="hidden" onChange={handleFileUpload} accept="image/*" />
          </label>
          <div className="h-6 border-l"></div>
          <button onClick={() => setTool('brush')} className={`rounded-md p-2 ${tool === 'brush' ? 'bg-gray-200' : 'hover:bg-gray-100'}`}><Brush className="h-5 w-5" /></button>
          <button onClick={() => setTool('eraser')} className={`rounded-md p-2 ${tool === 'eraser' ? 'bg-gray-200' : 'hover:bg-gray-100'}`}><Eraser className="h-5 w-5" /></button>
          <div className="h-6 border-l"></div>
          <button onClick={() => handleOrientationChange('portrait')} className={`rounded-md p-2 hover:bg-gray-100 ${orientation === 'portrait' ? 'bg-gray-200' : ''}`}><RectangleVertical className="h-5 w-5" /></button>
          <button onClick={() => handleOrientationChange('landscape')} className={`rounded-md p-2 hover:bg-gray-100 ${orientation === 'landscape' ? 'bg-gray-200' : ''}`}><RectangleHorizontal className="h-5 w-5" /></button>
          <button onClick={() => handleOrientationChange('original')} className={`rounded-md p-2 hover:bg-gray-100 ${orientation === 'original' ? 'bg-gray-200' : ''}`}><Ratio className="h-5 w-5" /></button>
          <div className="h-6 border-l"></div>
          {Object.entries(BRUSH_SIZES).map(([name, size]) => (
            <button
              key={name}
              onClick={() => setBrushSize(size)}
              className={`rounded-md p-2 text-sm capitalize hover:bg-gray-100 ${brushSize === size ? 'bg-gray-200' : ''}`}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={objectPrompt}
              onChange={(e) => setObjectPrompt(e.target.value)}
              placeholder="e.g., a red balloon"
              className="rounded-md border-gray-300 shadow-sm focus:border-gray-900 focus:ring-gray-900 sm:text-sm"
            />
            <button
              onClick={() => handleAiEdit('add-object')}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              <Wand2 className="h-4 w-4" /> Add
            </button>
          </div>
          <button
            onClick={() => handleAiEdit('retouch')}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" /> AI Retouch
          </button>
          <button
            onClick={() => handleAiEdit('upscale')}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            <ZoomIn className="h-4 w-4" /> Upscale
          </button>
          <button
            onClick={() => handleAiEdit('re-imagine')}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            <Shuffle className="h-4 w-4" /> Re-imagine
          </button>
        </div>
      </div>
      <div className="relative w-full bg-gray-100" style={{ height: dimensions.height }}>
        {image ? (
          <Stage
            width={dimensions.width}
            height={dimensions.height}
            onMouseDown={handleMouseDown}
            onMousemove={handleMouseMove}
            onMouseup={handleMouseUp}
            ref={stageRef}
            className="mx-auto"
          >
            <Layer>
              <KonvaImage image={image} width={dimensions.width} height={dimensions.height} />
              {lines.map((line, i) => (
                <Line
                  key={i}
                  points={line.points}
                  stroke="#df4b26"
                  strokeWidth={line.brushSize}
                  tension={0.5}
                  lineCap="round"
                  globalCompositeOperation={line.tool === 'eraser' ? 'destination-out' : 'source-over'}
                />
              ))}
            </Layer>
          </Stage>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center">
            <p className="text-gray-500">Upload an image to start editing</p>
          </div>
        )}
      </div>
    </div>
  );
}
