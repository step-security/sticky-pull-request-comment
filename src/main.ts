import * as fs from "node:fs"
import * as core from "@actions/core"
import * as github from "@actions/github"
import axios, {isAxiosError} from "axios"
import {
  commentsEqual,
  createComment,
  deleteComment,
  findPreviousComment,
  getBodyOf,
  getCommentById,
  minimizeComment,
  updateComment,
} from "./comment"
import {getBody, getConfig} from "./config"
import {
  validateAppend,
  validateBody,
  validateExclusiveModes,
  validateHideClassify,
} from "./validate"

async function validateSubscription(): Promise<void> {
  const eventPath = process.env.GITHUB_EVENT_PATH
  let repoPrivate: boolean | undefined

  if (eventPath && fs.existsSync(eventPath)) {
    const eventData = JSON.parse(fs.readFileSync(eventPath, "utf8"))
    repoPrivate = eventData?.repository?.private
  }

  const upstream = "marocchino/sticky-pull-request-comment"
  const action = process.env.GITHUB_ACTION_REPOSITORY
  const docsUrl = "https://docs.stepsecurity.io/actions/stepsecurity-maintained-actions"

  core.info("")
  core.info("\u001b[1;36mStepSecurity Maintained Action\u001b[0m")
  core.info(`Secure drop-in replacement for ${upstream}`)
  if (repoPrivate === false) core.info("\u001b[32m\u2713 Free for public repositories\u001b[0m")
  core.info(`\u001b[36mLearn more:\u001b[0m ${docsUrl}`)
  core.info("")

  if (repoPrivate === false) return

  const serverUrl = process.env.GITHUB_SERVER_URL || "https://github.com"
  const body: Record<string, string> = {action: action || ""}
  if (serverUrl !== "https://github.com") body.ghes_server = serverUrl
  try {
    await axios.post(
      `https://agent.api.stepsecurity.io/v1/github/${process.env.GITHUB_REPOSITORY}/actions/maintained-actions-subscription`,
      body,
      {timeout: 3000},
    )
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 403) {
      core.error(
        `\u001b[1;31mThis action requires a StepSecurity subscription for private repositories.\u001b[0m`,
      )
      core.error(`\u001b[31mLearn how to enable a subscription: ${docsUrl}\u001b[0m`)
      process.exit(1)
    }
    core.info("Timeout or API not reachable. Continuing to next step.")
  }
}

async function run(): Promise<undefined> {
  try {
<<<<<<< c421c902669cfed9753c77bd0ee3d921b81ff8d9
    await validateSubscription()
=======
    const {
      append,
      commentId,
      deleteOldComment,
      githubToken,
      header,
      hideAndRecreate,
      hideClassify,
      hideDetails,
      hideOldComment,
      ignoreEmpty,
      onlyCreateComment,
      onlyUpdateComment,
      pullRequestNumber,
      recreate,
      repo,
      skipUnchanged,
    } = getConfig()

    if (Number.isNaN(pullRequestNumber) || pullRequestNumber < 1) {
      core.info("no pull request numbers given: skip step")
      return
    }

>>>>>>> 882c328e85d2d8705312fe7b321e1b0e14dfe020
    validateExclusiveModes(
      deleteOldComment,
      recreate,
      onlyCreateComment,
      onlyUpdateComment,
      hideOldComment,
      hideAndRecreate,
    )
<<<<<<< c421c902669cfed9753c77bd0ee3d921b81ff8d9
=======
    validateAppend({
      append,
      hideDetails,
      skipUnchanged,
      deleteOldComment,
      recreate,
      onlyCreateComment,
      hideOldComment,
      hideAndRecreate,
    })
    validateHideClassify(hideClassify)

>>>>>>> 882c328e85d2d8705312fe7b321e1b0e14dfe020
    const body = await getBody()

    // delete and hide don't use the body, so ignore_empty must not skip them
    if (!body && ignoreEmpty && !deleteOldComment && !hideOldComment) {
      core.info("no body given: skip step by ignoreEmpty")
      return
    }

    validateBody(body, deleteOldComment, hideOldComment)

    const octokit = github.getOctokit(githubToken)
    const previous =
      (commentId && (await getCommentById(octokit, repo, pullRequestNumber, commentId))) ||
      (await findPreviousComment(octokit, repo, pullRequestNumber, header))

    core.setOutput("previous_comment_id", previous?.id)
    core.setOutput("previous_comment_node_id", previous?.id)

    if (!previous) {
      if (onlyUpdateComment || hideOldComment || deleteOldComment) {
        return
      }
      const created = await createComment(octokit, repo, pullRequestNumber, body, header)
      core.setOutput("created_comment_id", created?.data.id)
      core.setOutput("created_comment_node_id", created?.data.node_id)
      return
    }

    if (onlyCreateComment) {
      // don't comment anything, user specified only_create and there is an
      // existing comment, so this is probably a placeholder / introduction one.
      return
    }

    if (hideOldComment) {
      await minimizeComment(octokit, previous.id, hideClassify)
      return
    }

    if (deleteOldComment) {
      await deleteComment(octokit, previous.id)
      return
    }

    if (skipUnchanged && commentsEqual(body, previous.body || "", header)) {
      // don't recreate or update if the message is unchanged
      return
    }

    if (recreate) {
      await deleteComment(octokit, previous.id)
      const created = await createComment(octokit, repo, pullRequestNumber, body, header)
      core.setOutput("created_comment_id", created?.data.id)
      core.setOutput("created_comment_node_id", created?.data.node_id)
      return
    }

    if (hideAndRecreate) {
      await minimizeComment(octokit, previous.id, hideClassify)
      const created = await createComment(octokit, repo, pullRequestNumber, body, header)
      core.setOutput("created_comment_id", created?.data.id)
      core.setOutput("created_comment_node_id", created?.data.node_id)
      return
    }

    const previousBody = getBodyOf({body: previous.body || ""}, append, hideDetails)
    await updateComment(octokit, previous.id, body, header, previousBody)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? ` (HTTP ${String(error.status)})`
        : ""
    core.setFailed(message || `Request failed${status}`)
  }
}

run()
