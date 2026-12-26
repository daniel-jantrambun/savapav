"""Le plugin Biome, avec la vraie configuration du front (apps/web/biome.json), sur des fichiers temporaires."""

import subprocess
import tempfile
import unittest
from pathlib import Path

WEB = Path(__file__).resolve().parents[3] / "apps/web"


class ActionToastsTest(unittest.TestCase):
    def lint(self, code):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "Page.tsx"
            file.write_text(f"export const page = () => {code};\n")
            command = [WEB / "node_modules/.bin/biome", "lint", "--only=plugin", f"--config-path={WEB}", str(file)]
            result = subprocess.run(command, capture_output=True, text=True)
        output = result.stdout + result.stderr
        self.assertIn("Checked 1 file", output)
        refused = "toast.success()" in output
        self.assertEqual(result.returncode != 0, refused, output)
        return refused

    def test_action_result_outside_a_toast_is_refused(self):
        for code in (
            "<Alert kind={message.kind}>{message.text}</Alert>",
            "<Alert kind={message?.kind}>{message?.text}</Alert>",
            '<Alert kind="success">Profil enregistré.</Alert>',
            'window.alert("Profil enregistré.")',
            'alert("Profil enregistré.")',
        ):
            with self.subTest(code):
                self.assertTrue(self.lint(code))

    def test_page_state_and_toasts_are_accepted(self):
        for code in (
            "<Alert>{loadError}</Alert>",
            '<Alert kind="info">Courbes indisponibles.</Alert>',
            '<Alert kind={verdict === "realistic" ? "success" : "info"}>{text}</Alert>',
            'toast.success("Profil enregistré.")',
        ):
            with self.subTest(code):
                self.assertFalse(self.lint(code))


if __name__ == "__main__":
    unittest.main()
