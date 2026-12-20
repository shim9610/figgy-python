import asyncio
from io import BytesIO
import json
from zipfile import ZipFile

import numpy as np
import pytest

import figgyplot as fg


@pytest.mark.parametrize('source_backend,backend', [
    ('native', 'native'), ('native', 'webgpu'), ('webgpu', 'native'), ('webgpu', 'webgpu'),
])
def test_project_restores_edited_panels_and_binary_sources(tmp_path, source_backend, backend):
    name = tmp_path / 'research.figgy'
    with fg.Figure(backend=source_backend, figsize=(8, 6), dpi=96,
                   grid=[['main', 'mesh'], ['distribution', 'reaction']]) as source:
        source.subplots['main'].axes.plot(
            np.array([0, 1, 2], dtype=np.float32), np.array([1.1, 2, 1.5]),
        )
        source.subplots['mesh'].axes.tripcolor([0, 1, 0], [0, 0, 1], [2, 4, 3], triangles=[[0, 1, 2]])
        source.subplots['distribution'].axes.raincloud([[1, 2, 3], [3, 4, 5]], labels=['A', 'B'])
        source.subplots['reaction'].axes.feynman(
            [{'id': 'a', 'role': 'incoming'}, {'id': 'b', 'role': 'outgoing'}],
            [{'id': 'p', 'source': 'a', 'target': 'b', 'particle': 'fermion'}],
        ).propagator('p').set_momentum('q')
        source.subplots['main'].axes.set_title('Shared draft')
        source.set_theme('warm-paper').tight_layout()
        state = source.get_settings()
        binary = source._native.project_snapshot()[1:] if source_backend == backend == 'native' else None
        source.save_project(name)
    with ZipFile(name) as archive:
        manifest = json.loads(archive.read('project.json'))['sources']
        assert {item['kind'] for item in manifest if 'kind' in item} == {'record', 'ragged', 'triangles'}
        assert next(item for item in manifest if item.get('id') == 'series_0/x')['dtype'] == 'float32'
    with fg.load_project(name, backend=backend) as restored:
        assert restored.get_settings() == state
        assert restored.dpi == 96
        if binary is not None:
            assert restored._native.project_snapshot()[1:] == binary
            assert restored.to_png().startswith(b'\x89PNG')
        restored.subplots['main'].axes.plot([0, 1], [3, 4])
        assert len(restored.get_settings()['series']) == 5


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
def test_standalone_code_creates_a_new_figure_and_keeps_inline_hierarchy(backend):
    with fg.Figure(backend=backend) as source:
        source.axes[0].sunburst([{'label': 'All', 'children': [
            {'label': 'A', 'value': 2}, {'label': 'B', 'value': 3},
        ]}])
        source.set_theme('cool-slate').tight_layout()
        state = source.get_settings()
        code = source.to_code('new_plot', mode='standalone')
    namespace = {}
    exec(code, namespace)
    with namespace['new_plot'] as restored:
        assert restored.get_settings() == state


def test_standalone_code_preserves_native_chart_appearance_and_values():
    with fg.Figure(backend='native', dpi=72) as source:
        source.axes[0].plot([0, 1, 2], [2, 1, 3])
        source.set_theme('midnight').tight_layout()
        png = source.to_png()
        code = source.to_code(mode='standalone')
    namespace = {}
    exec(code, namespace)
    with namespace['fig'] as restored:
        assert restored.to_png() == png


def test_notebook_project_matches_retained_transferred_bytes_and_includes_no_data_without_sources():
    with fg.Figure(backend='webgpu', retain_notebook_data=True) as fig:
        fig.axes[0].plot([1, 2], [3, 4])
        manifest, buffers = fig._native.payload()
        fig._native.acknowledged()
        file = BytesIO()
        asyncio.run(fig.save_project_async(file))
        file.seek(0)
        with fg.load_project(file, backend='webgpu') as restored:
            assert restored._native.payload(seal=False) == (manifest, buffers)
    with fg.Figure(backend='webgpu') as fig:
        fig.axes[0].plot([1, 2], [3, 4])
        fig._native.acknowledged()
        fig._native.acknowledged()
        with pytest.raises(RuntimeError, match='retain_notebook_data=True'):
            fig.save_project(BytesIO())
        file = BytesIO(b'previous content')
        with pytest.raises(RuntimeError, match='Keep the Jupyter widget displayed'):
            asyncio.run(fig.save_project_async(file))
        assert file.getvalue() == b'previous content'
    with fg.Figure(backend='webgpu') as fig:
        fig.axes[0].energy_levels([{'id': 'a', 'column': 'S', 'energy': 0}])
        fig._native.acknowledged()
        file = BytesIO()
        fig.save_project(file)
        file.seek(0)
        with fg.load_project(file, backend='webgpu') as restored:
            assert restored.get_settings() == fig.get_settings()


def test_invalid_project_requires_an_archive_and_declared_sources():
    with pytest.raises(ValueError, match='invalid Figgy project'):
        fg.load_project(BytesIO(b'plain text'), backend='webgpu')
    with fg.Figure(backend='webgpu') as original:
        original.axes[0].plot([1, 2], [3, 4])
        source = BytesIO()
        original.save_project(source)
    bad = BytesIO()
    with ZipFile(source) as archive, ZipFile(bad, 'w') as malformed:
        for member in archive.namelist():
            malformed.writestr(member, b'\0' if member == 'data/0.bin' else archive.read(member))
    with pytest.raises(ValueError, match='invalid project source size'):
        fg.load_project(bad, backend='webgpu')


@pytest.mark.parametrize("dpi", [0, -1, float("inf")])
def test_project_checks_dpi_before_reconstructing_the_canvas(dpi):
    with fg.Figure(backend="webgpu") as fig:
        source = BytesIO()
        fig.save_project(source)
    with ZipFile(source) as archive:
        metadata = json.loads(archive.read("project.json"))
    metadata["dpi"] = dpi
    invalid = BytesIO()
    with ZipFile(invalid, "w") as archive:
        archive.writestr("project.json", json.dumps(metadata))
    with pytest.raises(ValueError, match="project dpi"):
        fg.load_project(invalid, backend="webgpu")
