declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.jpg' {
  const content: string;
  export default content;
}

// Safari's audio session (16.4+), not yet in TypeScript's DOM types. Setting
// it to "playback" lets Web Audio play with an iPhone's silent switch on.
// An interface, because only an interface can add to the built-in Navigator.
interface Navigator {
  audioSession?: { type: string };
}
