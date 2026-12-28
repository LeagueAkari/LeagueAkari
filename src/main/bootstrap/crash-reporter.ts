import { formatError } from '@shared/utils/errors'
import { app, crashReporter } from 'electron'
import { randomUUID } from 'node:crypto'
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Logger } from 'winston'

function configureWindowsCrashDirectory(logger: Logger) {
  try {
    const directory = join(dirname(app.getPath('exe')), 'crashes')
    mkdirSync(directory, { recursive: true })

    // Windows ACLs may prevent writes even when an existing directory passes fs.access.
    const probe = join(directory, `.${randomUUID()}.tmp`)
    writeFileSync(probe, '', { flag: 'wx' })
    unlinkSync(probe)
    app.setPath('crashDumps', directory)
  } catch (error) {
    logger.warn({
      message: `Using the default crash directory because the application directory is unavailable: ${formatError(error)}`,
      namespace: 'app'
    })
  }
}

export function startLocalCrashReporter(logger: Logger) {
  if (!app.isPackaged) {
    return
  }

  if (process.platform === 'win32') {
    configureWindowsCrashDirectory(logger)
  }

  try {
    crashReporter.start({ uploadToServer: false })
    logger.info({
      message: `Local crash dumps (uploads disabled): ${app.getPath('crashDumps')}`,
      namespace: 'app'
    })
  } catch (error) {
    logger.warn({
      message: `Failed to initialize local crash reporting: ${formatError(error)}`,
      namespace: 'app'
    })
  }
}
