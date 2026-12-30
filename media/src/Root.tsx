import { Composition } from 'remotion'
import { Hello } from './Hello'
import { Folktale } from './folktale/Folktale'
import { sampleProps } from './folktale/sample'

/** All videos live here. Ids are used on the command line: npx remotion render src/index.ts <id> out/<id>.mp4 */
export const Root = () => (
  <>
    {/* Smoke test only: proves the toolchain renders. 1920x1080, 30 fps, 3 s. */}
    <Composition id="Hello" component={Hello} durationInFrames={90} fps={30} width={1920} height={1080} />
    {/* Folktale program part. Length and fps come from the scene plan in the props (generator/src/scenes.mjs). 1920x1080. */}
    <Composition
      id="Folktale"
      component={Folktale}
      durationInFrames={sampleProps.plan.totalFrames}
      fps={sampleProps.plan.fps}
      width={1920}
      height={1080}
      defaultProps={sampleProps}
      calculateMetadata={({ props }) => ({ durationInFrames: props.plan.totalFrames, fps: props.plan.fps })}
    />
  </>
)
