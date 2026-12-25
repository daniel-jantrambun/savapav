"""La règle et le hook d'écriture, sur un dépôt temporaire avec un worktree."""

import json
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

HARNESS = Path(__file__).resolve().parents[2]
SCRIPTS = ["rules/worktree/check.sh", "claude-edit-hook.sh"]


class WorktreeTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.main = Path(tmp.name).resolve() / "depot"
        for script in SCRIPTS:
            target = self.main / "harness" / script
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(HARNESS / script, target)
        (self.main / ".gitignore").write_text(".env\n.claude/worktrees/\n")
        self.git("init", "-q", "-b", "main")
        self.git("add", ".")
        self.git("-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "init")
        self.worktree = self.main / ".claude/worktrees/tache"
        self.git("worktree", "add", "-q", "-b", "tache", str(self.worktree))

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.main, check=True, capture_output=True)

    def check(self, root, **env):
        env = {k: v for k, v in os.environ.items() if k != "CI"} | env
        return subprocess.run([root / "harness/rules/worktree/check.sh"], env=env, capture_output=True, text=True)

    def edit(self, path):
        payload = json.dumps({"tool_input": {"file_path": str(path)}})
        return subprocess.run([self.main / "harness/claude-edit-hook.sh"], input=payload, capture_output=True,
                              text=True).returncode

    def test_clean_main_passes(self):
        self.assertEqual(self.check(self.main).returncode, 0)

    def test_change_in_main_fails(self):
        (self.main / "nouveau.py").write_text("")
        result = self.check(self.main)
        self.assertEqual(result.returncode, 1)
        self.assertIn("nouveau.py", result.stdout)

    def test_other_branch_in_main_fails(self):
        self.git("switch", "-q", "-c", "feat/x")
        self.assertIn("feat/x", self.check(self.main).stdout)

    def test_human_docs_are_allowed_in_main(self):
        (self.main / "docs/decisions").mkdir(parents=True)
        (self.main / "docs/decisions/0099-x.md").write_text("")
        self.assertEqual(self.check(self.main).returncode, 0)

    def test_change_in_worktree_passes(self):
        (self.worktree / "nouveau.py").write_text("")
        self.assertEqual(self.check(self.worktree).returncode, 0)

    def test_ci_is_skipped(self):
        (self.main / "nouveau.py").write_text("")
        self.assertEqual(self.check(self.main, CI="true").returncode, 0)

    def test_hook_refuses_main_only(self):
        self.assertEqual(self.edit(self.main / "nouveau/dossier/a.py"), 2)
        self.assertEqual(self.edit(self.main / ".gitignore"), 2)
        self.assertEqual(self.edit(self.main / ".env"), 0)
        self.assertEqual(self.edit(self.worktree / "nouveau/a.py"), 0)
        self.assertEqual(self.edit(self.main.parent / "ailleurs.md"), 0)


if __name__ == "__main__":
    unittest.main()
