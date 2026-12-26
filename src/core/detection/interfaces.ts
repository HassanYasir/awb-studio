export type Rect = { x: number; y: number; width: number; height: number }; // points, top-left origin

export type DetectionResult = {
  method: 'geometry' | 'visual' | 'hybrid' | 'manual';
  bounds: Rect;
  confidence: number; // 0..1
  warnings: string[];
};

export interface AwbDetector {
  detect(fileUri: string, pageIndex: number): Promise<DetectionResult>;
}
