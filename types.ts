export interface Point {
  x: number;
  y: number;
}

export interface Path {
  points: Point[];
  strokeWidth: number;
  color: string;
}

export interface Layer {
  id: string;
  name: string;
  paths: Path[];
  visible: boolean;
}

export interface Texture {
  id: string;
  name: string;
  thumbnailUrl: string;
  promptText: string;
}

export interface SavedDesign {
  id: string;
  source: 
    | { type: 'draw', layers: Layer[] }
    | { type: 'upload', imageBase64: string };
  textureId: string;
  generatedImageUrl: string;
  createdAt: string;
}