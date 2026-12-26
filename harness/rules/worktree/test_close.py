"""Fermeture d'un worktree, sur un dépôt temporaire avec son « origin ». `uv` et `npm` sont remplacés."""

import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "worktree-close.sh"
IDENTITY = ["-c", "user.name=t", "-c", "user.email=t@example.invalid"]


class CloseTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.tmp = Path(tmp.name).resolve()
        self.main, self.log = self.tmp / "depot", self.tmp / "appels"
        self.worktree = self.main / ".claude/worktrees/feat-x"
        for folder in ("harness", "apps/web"):
            (self.main / folder).mkdir(parents=True)
        shutil.copy2(SCRIPT, self.main / "harness")
        (self.main / "apps/web/package.json").write_text("{}")
        (self.main / ".gitignore").write_text(".claude/worktrees/\n")
        self.fake("uv")
        self.fake("npm")
        self.git("init", "-q", "-b", "main")
        self.commit(self.main, "init")
        self.git("clone", "-q", "--bare", str(self.main), str(self.tmp / "origin.git"))
        self.git("remote", "add", "origin", str(self.tmp / "origin.git"))
        self.git("worktree", "add", "-q", "-b", "feat/x", str(self.worktree))
        (self.worktree / "nouveau.txt").write_text("")
        self.commit(self.worktree, "feat")

    def fake(self, name, status=0):
        """Commande qui note son dossier et ses arguments, au lieu d'installer."""
        command = self.tmp / "bin" / name
        command.parent.mkdir(exist_ok=True)
        command.write_text(f'#!/bin/sh\necho "{name} $PWD $*" >> "{self.log}"\nexit {status}\n')
        command.chmod(0o755)

    def git(self, *args, cwd=None):
        return subprocess.run(["git", *IDENTITY, *args], cwd=cwd or self.main, check=True, capture_output=True,
                              text=True).stdout

    def commit(self, cwd, message):
        self.git("add", ".", cwd=cwd)
        self.git("commit", "-q", "-m", message, cwd=cwd)

    def merge(self):
        self.git("push", "-q", "origin", "feat/x:main")

    def close(self, *args, cwd=None):
        env = os.environ | {"PATH": f"{self.tmp / 'bin'}:{os.environ['PATH']}"}
        return subprocess.run([self.main / "harness/worktree-close.sh", *(args or ["feat/x"])], cwd=cwd or self.main,
                              env=env, capture_output=True, text=True)

    def assert_kept(self, result, message):
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn(message, result.stderr)
        self.assertTrue(self.worktree.exists())
        self.assertIn("feat/x", self.git("branch"))

    def test_merged_branch_is_closed_and_main_updated(self):
        self.merge()
        result = self.close()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(self.worktree.exists())
        self.assertNotIn("feat/x", self.git("branch"))
        self.assertTrue((self.main / "nouveau.txt").exists())
        self.assertEqual(self.log.read_text().splitlines(), [
            f"uv {self.main} sync --quiet --locked --project {self.main}/apps/api",
            f"npm {self.main}/apps/web ci --silent",
        ])

    def test_unmerged_branch_is_kept(self):
        self.assert_kept(self.close(), "n'est pas mergée")
        self.assertFalse(self.log.exists())

    def test_uncommitted_work_is_kept(self):
        self.merge()
        (self.worktree / "brouillon.txt").write_text("")
        self.assert_kept(self.close(), "Modifications non commitées")

    def test_refuses_from_inside_the_worktree(self):
        self.merge()
        self.assert_kept(self.close(cwd=self.worktree), "Sortir d'abord du worktree")

    def test_failed_install_can_be_retried(self):
        self.merge()
        self.fake("npm", status=1)
        self.assert_kept(self.close(), "")
        self.fake("npm")
        self.assertEqual(self.close().returncode, 0)

    def test_usage(self):
        self.assertEqual(self.close("main").returncode, 2)
        self.assertEqual(self.close("feat/x", "feat/y").returncode, 2)


if __name__ == "__main__":
    unittest.main()
