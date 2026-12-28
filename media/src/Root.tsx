import { Composition } from 'remotion'
import { Hello } from './Hello'

/** All videos live here. Ids are used on the command line: npx remotion render src/index.ts <id> out/<id>.mp4 */
export const Root = () => (
  <>
    {/* Smoke test only: proves the toolchain renders. 1920x1080, 30 fps, 3 s. */}
    <Composition id="Hello" component={Hello} durationInFrames={90} fps={30} width={1920} height={1080} />
  </>
)
