"""Le plugin Biome, avec la vraie configuration du front (apps/web/biome.json), sur des fichiers temporaires."""

import subprocess
import tempfile
import unittest
from pathlib import Path

WEB = Path(__file__).resolve().parents[3] / "apps/web"


class StableButtonsTest(unittest.TestCase):
    def lint(self, jsx):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "Page.tsx"
            file.write_text(f"export const page = ({jsx});\n")
            command = [WEB / "node_modules/.bin/biome", "lint", "--only=plugin", f"--config-path={WEB}", str(file)]
            result = subprocess.run(command, capture_output=True, text=True)
        self.assertIn("Checked 1 file", result.stdout + result.stderr)
        refused = "StableLabel" in result.stdout + result.stderr
        self.assertEqual(result.returncode != 0, refused, result.stderr)
        return refused

    def test_changing_content_is_refused(self):
        for jsx in (
            '<Button disabled={busy}>{busy ? "Synchro…" : "Synchroniser"}</Button>',
            '<button type="button">{open && "Fermer"}</button>',
            "<Button>{`Synchro${busy ? '…' : ''}`}</Button>",
            '<Button><span>{busy ? "a" : "b"}</span></Button>',
            '<label className={buttonClass("secondary")}>{busy ? "Import…" : "Importer"}</label>',
        ):
            with self.subTest(jsx):
                self.assertTrue(self.lint(jsx))

    def test_stable_content_is_accepted(self):
        for jsx in (
            '<Button variant={busy ? "primary" : "danger"} disabled={a && b}>Synchroniser</Button>',
            '<Button><StableLabel labels={["Synchroniser", "Synchro…"]} shown={busy ? 1 : 0} /></Button>',
            '<button className="w-full">{busy ? "Connexion…" : "Se connecter"}</button>',
            '<p>{busy ? "Synchro…" : "Terminé"}</p>',
            '<div>{open ? <Button>Fermer</Button> : null}</div>',
        ):
            with self.subTest(jsx):
                self.assertFalse(self.lint(jsx))


if __name__ == "__main__":
    unittest.main()
