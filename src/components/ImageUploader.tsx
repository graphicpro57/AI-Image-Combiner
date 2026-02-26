import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, X, FileImage } from 'lucide-react';
import { cn } from '../lib/utils';

interface ImageUploaderProps {
  onFilesSelected: (files: File[]) => void;
}

export function ImageUploader({ onFilesSelected }: ImageUploaderProps) {
  const [files, setFiles] = useState<File[]>([]);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newFiles = [...files, ...acceptedFiles].slice(0, 5); // Limit to 5 files for now
      setFiles(newFiles);
      onFilesSelected(newFiles);
    },
    [files, onFilesSelected]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.bmp', '.tiff'],
    },
    multiple: true,
  });

  const removeFile = (fileToRemove: File) => {
    const newFiles = files.filter((file) => file !== fileToRemove);
    setFiles(newFiles);
    onFilesSelected(newFiles);
  };

  return (
    <div>
      <div
        {...getRootProps()}
        className={cn(
          'flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer',
          'bg-gray-50 hover:bg-gray-100 border-gray-300',
          { 'bg-blue-50 border-blue-400': isDragActive }
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
          <UploadCloud className="w-10 h-10 mb-3 text-gray-400" />
          <p className="mb-2 text-sm text-gray-500">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-gray-500">Supports: JPG, GIF, PNG, TIFF, BMP</p>
        </div>
      </div>

      {files.length > 0 && (
        <div className="mt-6">
          <h4 className="text-lg font-medium">Selected Images ({files.length}):</h4>
          <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-4">
            {files.map((file, index) => (
              <li key={index} className="relative group aspect-square overflow-hidden rounded-lg border">
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="w-full h-full object-cover"
                  onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)} // Clean up object URLs
                />
                <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    onClick={() => removeFile(file)}
                    className="p-1.5 bg-white text-gray-800 rounded-full hover:bg-gray-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-white bg-opacity-80 px-2 py-1 text-xs truncate">
                  {file.name}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
