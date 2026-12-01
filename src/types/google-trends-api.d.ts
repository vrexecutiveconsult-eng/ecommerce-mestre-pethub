declare module 'google-trends-api' {
  export interface GoogleTrendsOptions {
    keyword: string | string[];
    startTime?: Date;
    endTime?: Date;
    geo?: string;
    hl?: string;
    timezone?: number;
    category?: number;
    property?: '' | 'images' | 'news' | 'youtube' | 'froogle';
    granularTimeResolution?: boolean;
  }

  export function interestOverTime(options: GoogleTrendsOptions): Promise<string>;
}
