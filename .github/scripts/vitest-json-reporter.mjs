// Vitest's own JSON report, plus the errors it leaves out: a broken hook, a
// rejection nobody caught, a worker that died. Without them such a run can look
// like a pass.
import path from "node:path";
import { JsonReporter } from "vitest/reporters";

const asText = (error) => error.stack || `${error.name}: ${error.message}`;

/** The errors of a file and its describe blocks, which are not in its tests. */
const errorsAround = (task) =>
  task.type === "suite"
    ? [...(task.result?.errors ?? []), ...task.tasks.flatMap(errorsAround)]
    : [];

export default class extends JsonReporter {
  constructor(options = {}) {
    super(options);
  }

  async onFinished(files, unhandled = []) {
    this.errorsOutsideTests = [
      ...files.flatMap((file) =>
        errorsAround(file).map((error) => ({
          file: file.filepath,
          message: asText(error),
        })),
      ),
      ...unhandled.map((error) => ({
        file:
          error.VITEST_TEST_PATH &&
          path.resolve(this.ctx.config.root, error.VITEST_TEST_PATH),
        message: `${error.type}: ${asText(error)}`,
      })),
    ];
    await super.onFinished(files);
  }

  async writeReport(report) {
    const { errorsOutsideTests } = this;
    await super.writeReport(
      JSON.stringify({ ...JSON.parse(report), errorsOutsideTests }),
    );
  }
}
