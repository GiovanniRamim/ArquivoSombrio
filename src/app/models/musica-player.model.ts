export interface MusicaPlayer {
  id: number | string;
  titulo: string;
  artista?: string;
  link: string;
}

export const getVideoId = (url = ''): string | undefined =>
  url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1];
