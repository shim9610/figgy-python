"""The same stable-object commands drive Python and both property inspectors."""
import copy
import pytest
import figgyplot as fg


def object_for(fig,target):
    return next(v for v in fig.editor_properties() if v['target']==target)


def edit(fig,target,property_id,value):
    owner=object_for(fig,target)
    return fig.edit_property(owner['id'],property_id,value,expected_revision=fig.revision)


def test_editor_benchmark_reports_the_installed_renderer():
    import json
    from pathlib import Path
    import runpy

    script = Path(__file__).resolve().parents[1] / "scripts" / "benchmark_editor_catalog.py"
    result = runpy.run_path(str(script))["measure"](counts=(2,), repeats=1)
    path = Path(fg.__file__).parent / "assets" / "provenance.json"
    release = json.loads(path.read_text(encoding="utf-8"))
    assert result["figgyplot"] == fg.__version__
    assert result["renderer"] == release["native_packages"]["figgy-renderer"]["version"]
    assert result["upstream_revision"] == release["native_packages"]["figgy-renderer"]["upstream_revision"]
    assert [row["mode"] for row in result["results"]] == ["full", "compact", "selected"]


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
def test_parallel_lines_offer_only_supported_properties(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].parallel_coordinates([[1, 2, 3], [2, 1, 4]], id='parallel')
        fields = {field['id'] for field in object_for(fig, 'parallel')['fields']}
        assert {field for field in fields if field.startswith(('Line/', 'Area fill/'))} == {
            'Line/line_color', 'Line/line_width',
        }
        edit(fig, 'parallel', 'Line/line_width', 6)
        assert fig.get_settings()['series'][0]['render_type']['Parallel']['line']['line_width'] == 6


@pytest.mark.parametrize('backend',['native','webgpu'])
@pytest.mark.parametrize('kind',['line','vector','histogram','contour'])
def test_contextual_styles_have_real_commands_and_replay(backend,kind):
    with fg.Figure(backend=backend,id='property') as fig:
        ax=fig.axes[0]
        if kind=='line':
            ax.plot([0,1,2],[1,3,2],id='signal');prop='Line/interpolation';value='StepMid';path=['Line','line','interpolation']
        elif kind=='vector':
            ax.quiver([0,1],[1,2],[2,1],[1,3],id='signal');prop='Vectors/head_width_px';value=14;path=['Vector','style','head_width_px']
        elif kind=='histogram':
            ax.hist([0,1,1,2],id='signal');prop='Bars/baseline';value=-1;path=['Histogram','bar','baseline']
        else:
            ax.contour([[0,1],[2,3]],levels=[.5,1.5,2.5],id='signal');prop='Contours/levels';value=[.75,1.25,2.25];path=['Contour','contour','levels']
        before=fig.get_settings();count=fig.edit_history['undo_count']
        owner=object_for(fig,'signal')
        assert len({v['id'] for v in owner['fields']})==len(owner['fields'])
        assert any(v['id']==prop for v in owner['fields'])
        edit(fig,'signal',prop,value)
        result=fig.get_settings()['series'][0]['render_type']
        for key in path:result=result[key]
        assert result==value
        after=fig.get_settings()
        assert fig.edit_history['undo_count']==count+1
        fig.undo();assert fig.get_settings()==before
        fig.redo();assert fig.get_settings()==after
        exec(fig.to_code(mode='exact'),{'fig':fig})
        assert fig.get_settings()==after


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_camera_properties_share_validation_history_and_code_replay(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].plot_surface([0, 1], [0, 1], [[0, 1], [2, 3]])
        configured = dict(azimuth_degrees=43.5, elevation_degrees=16.5,
                          distance=6.5, projection='Perspective', box_aspect=[1.5, 1, .75])
        before = fig.get_settings()
        owner = object_for(fig, 'data_area')
        assert {field['id'].split('/', 1)[1] for field in owner['fields']
                if field['group'] == '3D camera'} == configured.keys()
        for key, value in configured.items():
            edit(fig, 'data_area', f'3D camera/{key}', value)
        accepted = fig.get_settings()
        assert accepted['config']['view_3d'] == configured
        revision = fig.revision
        with pytest.raises(ValueError):
            edit(fig, 'data_area', '3D camera/distance', 1000)
        assert fig.get_settings() == accepted and fig.revision == revision
        for _ in configured:
            fig.undo()
        assert fig.get_settings() == before
        for _ in configured:
            fig.redo()
        assert fig.get_settings() == accepted
        exec(fig.to_code(mode='exact'), {'fig': fig})
        assert fig.get_settings() == accepted


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_enable_contour_labels_then_edit_their_typography(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].contour([[0,1],[2,3]],levels=[.5,1.5,2.5],id='field')
        before=fig.get_settings()
        edit(fig,'field','Contours/show_labels',True)
        edit(fig,'field','Contour labels/font_size',18)
        state=fig.get_settings()['series'][0]['render_type']['Contour']['contour']
        assert state['labels']['visible'] and state['labels']['font_size']==18
        edit(fig,'field','Contours/show_labels',False)
        assert 'labels' not in fig.get_settings()['series'][0]['render_type']['Contour']['contour']
        fig.undo();assert fig.get_settings()['series'][0]['render_type']['Contour']['contour']['labels']['font_size']==18
        fig.undo();fig.undo();assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_area_fill_is_explicit_and_can_be_removed_without_touching_arrays(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].plot([0,1,2],[1,3,2],id='signal')
        before=fig.get_settings()
        edit(fig,'signal','Area fill/enabled',True)
        edit(fig,'signal','Line/fill/ToBaseline',-2)
        assert fig.get_settings()['series'][0]['render_type']['Line']['line']['fill']=={'ToBaseline':-2}
        edit(fig,'signal','Area fill/enabled',False)
        assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_grid_weights_and_gap_reflow_named_panels_atomically(backend):
    with fg.Figure(backend=backend,id='layout',grid=[['left','right']]) as fig:
        before=fig.get_settings()
        edit(fig,'figure','Figure grid/column_weights',[1,2])
        state=fig.get_settings();left=state['config']['chart_area'];right=state['config']['subplots'][0]['config']['chart_area']
        assert right['width']==2*left['width']
        assert left['width']+right['width']+state['identity']['layout']['gap']==960
        owner=object_for(fig,'figure');revision=fig.revision;history=fig.edit_history
        with pytest.raises(ValueError,match='100 logical|gaps'):
            fig.edit_property(owner['id'],'Figure grid/gap',900,expected_revision=revision)
        assert fig.get_settings()==state and fig.revision==revision and fig.edit_history==history
        fig.undo();assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_wrong_owner_bad_choice_stale_revision_preserve_the_complete_document(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].plot([0,1],[1,2],id='signal')
        before=fig.get_settings();revision=fig.revision;history=fig.edit_history
        owner=object_for(fig,'signal')
        for oid,pid,value in [('missing','Line/line_width',4),(owner['id'],'Line/line_style','bogus'),(owner['id'],'Line/x_column','other')]:
            with pytest.raises(ValueError):fig.edit_property(oid,pid,value,expected_revision=revision)
        with pytest.raises(ValueError,match='stale'):fig.edit_property(owner['id'],'Line/line_width',7,expected_revision=revision-1)
        assert fig.get_settings()==before and fig.revision==revision and fig.edit_history==history


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_catalog_explains_fixed_colors_and_sparse_overrides(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].scatter([0,1],[1,2],id='fixed')
        fig.axes[0].scatter([0,1],[2,3],c=[1,2],id='mapped')
        assert any('fixed RGB' in v for v in object_for(fig,'fixed')['notices'])
        assert any('Colors use mapped/color' in v for v in object_for(fig,'mapped')['notices'])
        before=copy.deepcopy(fig.get_settings())
        fig.editor_properties()
        assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_value_mapping_uses_resident_extents_and_preserves_explicit_overrides(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].scatter([0,1,2],[10,30,20],id='signal')
        before=fig.get_settings()
        edit(fig,'signal','Color mapping/source','signal/y')
        state=fig.get_settings()
        assert state['series'][0]['render_type']['Scatter']['scatter']['point_color_map']=={'column':'signal/y'}
        assert [state['config']['colorbar']['axis'][k] for k in ('min','max')]==[10,30]
        edit(fig,'signal','Size mapping/source','signal/y')
        size=fig.get_settings()['series'][0]['render_type']['Scatter']['scatter']['point_size_map']
        assert [size[k] for k in ('domain_min','domain_max')]==[10,30]
        fig.configure(series={'signal':{'render_type':{'Scatter':{'scatter':{'point_style_overrides':[{'index':1,'point_color':{'r':1.,'g':0.,'b':0.,'a':1.}}]}}}}})
        current=fig.get_settings();edit(fig,'signal','Color scale/colormap','Magma')
        assert fig.get_settings()['series'][0]==current['series'][0]
        assert '1 explicit' in ' '.join(object_for(fig,'signal')['notices'])
        fig.undo();fig.undo();fig.undo();fig.undo()
        assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_named_grid_slot_swap_retains_ids_and_is_undoable(backend):
    with fg.Figure(backend=backend,id='slots',grid=[['left','right']]) as fig:
        before=fig.get_settings()
        edit(fig,'figure','Figure grid/slot/left','right')
        state=fig.get_settings()
        assert state['identity']['layout']['placement']=={'left':'right','right':'left'}
        assert state['identity']['panels']==before['identity']['panels']
        assert state['config']['chart_area']['x']==486
        fig.undo();assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_vector_scale_mode_exposes_the_new_units(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].quiver([0,1],[1,2],[2,1],[1,3],id='signal')
        edit(fig,'signal','Vectors/scale_mode','Data')
        edit(fig,'signal','Vectors/scale/Data/factor',2)
        assert fig.get_settings()['series'][0]['render_type']['Vector']['style']['scale']=={'Data':{'factor':2}}
        edit(fig,'signal','Vectors/scale_mode','Pixels')
        assert fig.get_settings()['series'][0]['render_type']['Vector']['style']['scale']=={'Pixels':{'px_per_unit':1}}


@pytest.mark.parametrize('backend',['native','webgpu'])
@pytest.mark.parametrize('kind',['cartesian','categorical','boxplot'])
def test_annotation_coordinates_convert_using_the_actual_axis_contract(backend,kind):
    with fg.Figure(backend=backend) as fig:
        ax=fig.axes[0]
        if kind=='cartesian':
            ax.plot([0,10],[0,20],id='signal');ax.set_xlim(0,10);ax.set_ylim(0,20);x,y=2,5;ratio=(.2,.75);owner='config'
        elif kind=='categorical':
            ax.bar(['A','B'],[5,10]);ax.set_ylim(0,15);x,y=0,5;ratio=(.25,2/3);owner='config'
        else:
            ax.boxplot([[1,2,3],[2,4,6]]);fig.configure_bounded('boxplot',value_range=[0,10]);x,y=0,5;ratio=(.25,.5);owner='config'
        ax.text(x,y,'Probe',coords='data',id='probe')
        before=fig.get_settings();target='annotation:probe'
        edit(fig,target,'Coordinates/anchor','Ratio')
        anchor=fig.get_settings()[owner]['annotations']['items'][0]['kind']['Text']['anchor']
        assert [anchor['Ratio'][key] for key in ('x','y')]==pytest.approx(ratio,abs=1e-7)
        edit(fig,target,'Coordinates/anchor','Data')
        anchor=fig.get_settings()[owner]['annotations']['items'][0]['kind']['Text']['anchor']
        assert [anchor['Data'][key] for key in ('x','y')]==pytest.approx([x,y],abs=1e-6)
        fig.undo();fig.undo();assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_annotation_order_tracks_stable_ids_and_restores_bounded_selection(backend):
    with fg.Figure(backend=backend) as fig:
        ax=fig.axes[0];ax.boxplot([[1,2,3],[2,4,6]])
        ax.text(.2,.3,'First',coords='ratio',id='first');ax.text(.4,.5,'Second',coords='ratio',id='second')
        state=fig.get_settings();state['config']['active_layer']='Annotations';fig.apply_settings(state)
        before=fig.get_settings();stable=object_for(fig,'annotation:first')['id']
        fig.edit_property(stable,'Annotation/order',2,expected_revision=fig.revision)
        after=fig.get_settings()
        assert [v['id'] for v in after['config']['annotations']['items']]==['second','first']
        assert fig.editor_properties(stable)['target']=='annotation:first'
        fig.undo();assert fig.get_settings()==before
        fig.redo();assert fig.get_settings()==after


def test_compact_inspector_transport_resolves_to_the_complete_property_catalog():
    import json
    from figgyplot._native import editor_catalog_json
    with fg.Figure(backend='webgpu') as fig:
        fig.axes[0].scatter([0,1],[1,2],c=[2,3],id='first')
        fig.axes[0].scatter([0,1],[3,4],id='second')
        full=fig.editor_properties();compact=json.loads(editor_catalog_json(json.dumps(fig.get_settings()),compact=True))
        resolved=copy.deepcopy(compact['objects'])
        refs=0
        for owner in resolved:
            for field in owner['fields']:
                if field.pop('choices_ref',None)=='columns':field['choices']+=compact['columns'];refs+=1
        assert refs==6 and len(set(compact['columns']))==len(compact['columns'])
        assert resolved==full

@pytest.mark.parametrize('backend',['native','webgpu'])
def test_optional_shapes_palettes_and_label_placements_have_controls(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].scatter([0,1],[1,2],id='points')
        owner=object_for(fig,'points')
        for group in ('Marker palette','Marker point overrides'):
            action=next(v for v in fig.editor_properties(owner['id'])['fields'] if v['id']==group+'/add')
            fig.edit_property(owner['id'],action['id'],True,expected_revision=fig.revision)
        edit(fig,'points','Marker palette/entry/1/override/point_size',True)
        edit(fig,'points','Marker palette/entry/1/point_size',9)
        edit(fig,'points','Marker palette/source','points/x')
        state=fig.get_settings()['series'][0]['render_type']['Scatter']['scatter']
        assert state['point_style_table'][0]['point_size']==9
        assert state['point_style_index_column']=='points/x'
        assert state['point_style_overrides'][0]['index']==0
        action=next(v for v in fig.editor_properties(owner['id'])['fields'] if v['id']=='Marker point overrides/remove/0')
        fig.edit_property(owner['id'],action['id'],True,expected_revision=fig.revision)
        assert not fig.get_settings()['series'][0]['render_type']['Scatter']['scatter'].get('point_style_overrides')
        fig.undo();assert fig.get_settings()['series'][0]['render_type']['Scatter']['scatter']['point_style_overrides'][0]['index']==0
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].pie([3,2,1]);edit(fig,'data_area','Pie / donut/mode','Donut')
        assert fig.get_settings()['radial']['kind']=={'Donut':{'inner_radius':.5}}
        edit(fig,'data_area','Pie / donut/Donut/inner_radius',.6)
        assert fig.get_settings()['radial']['kind']['Donut']['inner_radius']==pytest.approx(.6)
        edit(fig,'data_area','Pie / donut/mode','Pie');assert fig.get_settings()['radial']['kind']=='Pie'
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].contour([[0,1],[2,3]],levels=[.5,1.5,2.5],id='field')
        edit(fig,'field','Contours/level_colors',True)
        assert len(fig.get_settings()['series'][0]['render_type']['Contour']['contour']['per_level_color'])==3
        edit(fig,'field','Contours/show_labels',True);edit(fig,'field','Contour labels/background',True)
        owner=object_for(fig,'field');action=next(v for v in owner['fields'] if v['id']=='Label positions/add')
        fig.edit_property(owner['id'],action['id'],True,expected_revision=fig.revision)
        edit(fig,'field','Label positions/entry/1/x',.25)
        labels=fig.get_settings()['series'][0]['render_type']['Contour']['contour']['labels']
        assert labels['bg_color']['a']==1 and labels['anchors'][0]['x']==.25


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_shared_axis_command_adopts_target_range_and_detaches_without_restyling(backend):
    with fg.Figure(backend=backend,id='links',grid=[['left','middle','right']]) as fig:
        for name in ('left','middle','right'):fig.subplots[name].axes.plot([1,2],[2,3],id=name+'/data')
        fig.subplots['right'].axes.set_xlim(-5,15)
        before=fig.get_settings()
        left=next(v for v in fig.editor_properties() if v['id']=='panel/left')
        fig.edit_property(left['id'],'Shared axes/x','right',expected_revision=fig.revision)
        after=fig.get_settings()
        assert after['config']['subplots'][1]['link_x']=='Parent'
        assert [after['config']['bottom_x'][k] for k in ('min','max')]==[-5,15]
        assert after['config']['bottom_x']['label_style']==before['config']['bottom_x']['label_style']
        fig.subplots['right'].axes.set_xlim(-10,20)
        assert fig.get_settings()['config']['bottom_x']['min']==-10
        fig.edit_property(left['id'],'Shared axes/x','',expected_revision=fig.revision)
        detached=fig.get_settings();assert detached['config']['subplots'][1].get('link_x') is None
        assert not detached['identity']['groups']
        fig.undo();assert fig.get_settings()['config']['subplots'][1]['link_x']=='Parent'


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_vector_color_source_uses_the_same_panel_scale_command(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].quiver([0,1],[1,2],[2,1],[1,3],id='arrows')
        edit(fig,'arrows','Color mapping/source','arrows/u')
        state=fig.get_settings();assert state['series'][0]['render_type']['Vector']['style']['color_map']=={'Column':'arrows/u'}
        assert [state['config']['colorbar']['axis'][k] for k in ('min','max')]==[1,2]
        edit(fig,'arrows','Color scale/colormap','Turbo')
        assert fig.get_settings()['config']['colorbar']['colormap']=='Turbo'

@pytest.mark.parametrize('backend',['native','webgpu'])
@pytest.mark.parametrize('family',['radial','categorical','boxplot','radar'])
def test_independent_bounded_styles_can_be_enabled_and_return_to_inheritance(backend,family):
    with fg.Figure(backend=backend) as fig:
        ax=fig.axes[0]
        if family=='radial':ax.pie([3,2,1])
        elif family=='categorical':ax.bar(['A','B'],[3,5])
        elif family=='boxplot':ax.boxplot([[1,2,3],[2,4,6]])
        else:ax.radar(['A','B','C'],[[2,3,4]])
        if family != 'radial':
            sid = fig.get_settings()['series'][0]['series_id']
            owner = object_for(fig, sid)
            before = fig.get_settings()
            key, value = ('Appearance/style/line_width_px',5.) if family == 'radar' else ('Appearance/style/texture_strength',.6)
            fig.edit_property(owner['id'],key,value,expected_revision=fig.revision)
            body = next(iter(fig.get_settings()['series'][0]['render_type'].values()))
            assert body['style'][key.rsplit('/',1)[-1]] == pytest.approx(value)
            fig.undo();assert fig.get_settings()==before
            return
        owner=next(v for v in fig.editor_properties() if v['id'].startswith('bounded/series/'))
        before=fig.get_settings()
        fig.edit_property(owner['id'],'Series style/custom',True,expected_revision=fig.revision)
        item=fig.get_settings()[family]['slices' if family=='radial' else 'series'][0]
        assert isinstance(item['style'],dict)
        if family in ('categorical','boxplot'):
            state=fig.get_settings();state[family]['selected']={'series_id':state[family]['series'][0]['id'],'category_id':state[family]['categories'][1]['id']};fig.apply_settings(state)
            fig.edit_property(owner['id'],'Selected item/custom',True,expected_revision=fig.revision)
            item=fig.get_settings()[family]['overrides'][0]
            assert item['target']['category_id']==state[family]['categories'][1]['id']
            fig.edit_property(owner['id'],'Selected item/style/texture_strength',.6,expected_revision=fig.revision)
            assert fig.get_settings()[family]['overrides'][0]['style']['texture_strength']==pytest.approx(.6)
            fig.edit_property(owner['id'],'Selected item/custom',False,expected_revision=fig.revision)
            assert fig.get_settings()[family]['overrides']==[]
        fig.edit_property(owner['id'],'Series style/custom',False,expected_revision=fig.revision)
        assert fig.get_settings()[family]['slices' if family=='radial' else 'series'][0].get('style') is None


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_polar_optional_controls_and_grid_vector_colors(backend):
    with fg.Figure(backend=backend) as fig:
        ax=fig.axes[0];ax.plot([0,90,180],[1,2,1],id='polar');ax.set_polar()
        edit(fig,'data_area','Polar coordinates/interpolation_mode','Arc')
        edit(fig,'data_area','Polar coordinates/interpolation/Arc/pieces',8)
        edit(fig,'data_area','Polar coordinates/limit_sector',True)
        edit(fig,'data_area','Polar coordinates/sector',[0,180])
        assert fig.get_settings()['config']['polar']['interpolation']=={'Arc':{'pieces':8}}
        assert fig.get_settings()['config']['polar']['sector']==[0,180]
        edit(fig,'data_area','Polar coordinates/limit_sector',False)
        assert fig.get_settings()['config']['polar'].get('sector') is None
        edit(fig, 'data_area', 'Polar coordinates/fixed/radial_label_angle_degrees', True)
        edit(fig, 'data_area', 'Polar coordinates/radial_label_angle_degrees', 45)
        edit(fig, 'data_area', 'Polar coordinates/fixed/radius_labels_skipped', True)
        edit(fig, 'data_area', 'Polar coordinates/radius_labels_skipped', 2)
        polar = fig.get_settings()['config']['polar']
        assert polar['radial_label_angle_degrees'] == 45 and polar['radius_labels_skipped'] == 2
        edit(fig, 'data_area', 'Polar coordinates/fixed/radial_label_angle_degrees', False)
        code = fig.to_code()
        current = fig.get_settings()
        exec(code, {'fig': fig})
        assert fig.get_settings() == current
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].quiver([0,1],[1,2],[[1,2],[3,4]],[[2,1],[4,3]],id='grid')
        edit(fig,'grid','Color mapping/grid_source','Horizontal component')
        state=fig.get_settings();vector=state['series'][0]['render_type']['Vector']
        assert vector['style']['color_map']['Grid']==vector['components']['Grid']['u']
        assert [state['config']['colorbar']['axis'][k] for k in ('min','max')]==[1,4]
        edit(fig,'grid','Color mapping/grid_source','Fixed')
        assert fig.get_settings()['series'][0]['render_type']['Vector']['style'].get('color_map') is None

@pytest.mark.parametrize('backend',['native','webgpu'])
def test_timestamp_format_modes_are_typed_commands_and_preserve_numeric_domains(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].plot([0,1,2],[1,3,2],id='signal')
        owner=object_for(fig,'tick_labels_bottom');before=fig.get_settings()
        field=next(v for v in owner['fields'] if v['path'].endswith('/format'))
        prefix=field['id']+'/Timestamp/'
        fig.edit_property(owner['id'],field['id'],'Timestamp',expected_revision=fig.revision)
        for prop,value in [('timezone/mode','FixedOffsetMinutes'),('timezone/FixedOffsetMinutes',540),('label/mode','Pattern'),('label/Pattern','%Y-%m-%d %H:%M'),('fractional/mode','Fixed'),('fractional/Fixed',2),('tick_policy','NumericSpacing')]:
            fig.edit_property(owner['id'],prefix+prop,value,expected_revision=fig.revision)
        axis=fig.get_settings()['config']['bottom_x'];stamp=axis['label_style']['format']['Timestamp']
        assert stamp['timezone']=={'FixedOffsetMinutes':540}
        assert stamp['label']=={'Pattern':'%Y-%m-%d %H:%M'} and stamp['fractional']=={'Fixed':2}
        for key in ('min','max','major_spacing','scale'):assert axis[key]==before['config']['bottom_x'][key]
        for _ in range(8):fig.undo()
        assert fig.get_settings()==before

@pytest.mark.parametrize('backend',['native','webgpu'])
def test_semantic_tick_spacing_resolves_its_owner_independently_of_active_panel(backend):
    with fg.Figure(backend=backend,grid=[['left','right']]) as fig:
        fig.subplots['left'].axes.plot([0,10],[0,10],id='left/data')
        fig.subplots['right'].axes.plot([0,10],[0,10],id='right/data')
        fig.share_axes('x',['left','right'])
        before=fig.get_settings();owner=next(v for v in fig.editor_properties() if v['id']=='panel/right/axis_bottom')
        prop=next(v['id'] for v in owner['fields'] if v['path'].endswith('/major_spacing'))
        fig.edit_property(owner['id'],prop,2,expected_revision=fig.revision)
        state=fig.get_settings()
        assert state['identity']['tick_modes']['left']['bottom_x']=='Fixed'
        assert state['identity']['tick_modes']['right']['bottom_x']=='Fixed'
        assert state['config']['bottom_x']['major_spacing']==state['config']['subplots'][0]['config']['bottom_x']['major_spacing']==2
        assert state['config'].get('active_layer')==before['config'].get('active_layer')
        fig.undo();assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_slice_optional_label_controls_remain_booleans_and_materialize_colors(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].pie([3,2,1]);owner=next(v for v in fig.editor_properties() if v['id']=='bounded/series/slice_0_0')
        for prop in ('custom_labels','custom_label_format','custom_label_color'):
            field=next(v for v in fig.editor_properties(owner['id'])['fields'] if v['id']=='Slice labels/'+prop)
            assert field['kind']=='boolean' and not field['choices']
            fig.edit_property(owner['id'],field['id'],True,expected_revision=fig.revision)
        item=fig.get_settings()['radial']['slices'][0]
        assert item['labels'] is not None and item['label_format'] is not None and item['label_color']['a']==1

@pytest.mark.parametrize('backend',['native','webgpu'])
def test_axis_membership_preserves_existing_group_ids_and_noop_commands(backend):
    with fg.Figure(backend=backend,grid=[['a','b','c','d']]) as fig:
        for name in ('a','b','c','d'):fig.subplots[name].axes.plot([0,1],[1,2],id=name+'/data')
        fig.share_axes('x',['a','b','c'],id='time');fig.share_axes('y',['c','d'],id='temperature')
        owner=fig.editor_properties('panel/a');before=fig.get_settings();revision=fig.revision;history=fig.edit_history
        current=next(v['value'] for v in owner['fields'] if v['id']=='Shared axes/x')
        fig.edit_property(owner['id'],'Shared axes/x',current,expected_revision=revision)
        assert fig.get_settings()==before and fig.revision==revision and fig.edit_history==history
        fig.edit_property(owner['id'],'Shared axes/x','',expected_revision=fig.revision)
        groups=fig.get_settings()['identity']['groups']
        assert set(groups)=={'time','temperature'} and groups['time']['members']==['b','c']
        assert groups['temperature']==before['identity']['groups']['temperature']
        fig.undo();assert fig.get_settings()==before


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_reapplying_an_enabled_optional_control_preserves_its_custom_values(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].pie([3,2,1]);edit(fig,'data_area','Pie / donut/mode','Donut');edit(fig,'data_area','Pie / donut/Donut/inner_radius',.7)
        before=fig.get_settings();revision=fig.revision;history=fig.edit_history
        edit(fig,'data_area','Pie / donut/mode','Donut')
        assert fig.get_settings()==before and fig.revision==revision and fig.edit_history==history


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_size_only_point_styles_inherit_mapped_colors_until_explicit_override(backend):
    with fg.Figure(backend=backend) as fig:
        ax=fig.axes[0];ax.scatter([0,1,2],[1,1,1],c=[0,.5,1],s=400,id='points');ax.set_xlim(-.5,2.5);ax.set_ylim(0,2)
        before=fig.get_settings();owner=object_for(fig,'points')
        if backend=='native':
            import json
            def colors():
                pixels=fig.render_rgba()[:,:,:3].astype(int)
                x,y,w,h=json.loads(fig._native.bounds_json('data_area'))['rect']
                result=[]
                for i in range(3):
                    cx=round(x+2+(w-4)*(i+.5)/3);cy=round(y+h/2)
                    block=pixels[cy-3:cy+4,cx-3:cx+4].reshape(-1,3)
                    saturation=block.max(axis=1)-block.min(axis=1)
                    opaque=block[saturation==saturation.max()]
                    result.append(opaque[opaque.sum(axis=1).argmin()].tolist())
                return result
            mapped_colors=colors()
        fig.edit_property(owner['id'],'Marker palette/add',True,expected_revision=fig.revision)
        assert fig.get_settings()['series'][0]['render_type']['Scatter']['scatter']['point_style_table']==[{}]
        edit(fig,'points','Marker palette/source','points/x')
        edit(fig,'points','Marker palette/entry/1/override/point_size',True)
        edit(fig,'points','Marker palette/entry/1/point_size',9)
        style=fig.get_settings()['series'][0]['render_type']['Scatter']['scatter']
        assert style['point_style_table']==[{'point_size':9}]
        if backend=='native':assert colors()==mapped_colors
        assert style['point_color_map']==before['series'][0]['render_type']['Scatter']['scatter']['point_color_map']
        edit(fig,'points','Marker palette/entry/1/override/point_color',True)
        assert fig.get_settings()['series'][0]['render_type']['Scatter']['scatter']['point_style_table'][0]['point_color']==style['point_color']
        # The shader's documented order is override > value map > table > base.
        if backend=='native':assert colors()==mapped_colors
        edit(fig,'points','Marker palette/entry/1/override/point_color',False)
        assert fig.get_settings()['series'][0]['render_type']['Scatter']['scatter']['point_style_table']==[{'point_size':9}]
        if backend=='native':assert colors()==mapped_colors
        fig.edit_property(owner['id'],'Marker point overrides/add',True,expected_revision=fig.revision)
        edit(fig,'points','Marker point overrides/entry/1/override/point_color',True)
        if backend=='native':assert colors()[0]!=mapped_colors[0]
        edit(fig,'points','Marker point overrides/entry/1/override/point_color',False)
        if backend=='native':assert colors()==mapped_colors

@pytest.mark.parametrize('backend',['native','webgpu'])
def test_colorbar_title_command_preserves_character_style_and_replays(backend):
    with fg.Figure(backend=backend) as fig:
        ax=fig.axes[0];ax.imshow([[0,1],[2,3]],id='field');ax.set_title('Temperature')
        text=copy.deepcopy(fig.get_settings()['config']['chart_title']['text']);text['segments'][0]['bold']=True
        fig.configure(config={'colorbar':{'axis':{'title_option':{'visible':True,'text':text}}}})
        before=fig.get_settings();owner=fig.editor_properties('panel/main/colorbar_title')
        fig.edit_property(owner['id'],'Title/text/plain_text','Temperature (K)',expected_revision=fig.revision)
        after=fig.get_settings();rich=after['config']['colorbar']['axis']['title_option']['text']
        assert ''.join(v['text'] for v in rich['segments'])=='Temperature (K)' and rich['segments'][0]['bold']
        assert rich['font_size']==text['font_size']
        fig.undo();assert fig.get_settings()==before
        fig.redo();assert fig.get_settings()==after
        exec(fig.to_code(mode='exact'),{'fig':fig});assert fig.get_settings()==after


@pytest.mark.parametrize('backend',['native','webgpu'])
def test_radial_detail_slice_commands_resolve_the_selected_group(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].pie([3,2,1])
        child=copy.deepcopy(fig.get_settings()['radial']['slices'][0]);child.update(value=1,label='Detail A')
        other=copy.deepcopy(child);other.update(value=2,label='Detail B')
        fig.configure_radial(split={'slice_index':0,'children':[child,other],'kind':'Pie'})
        before=fig.get_settings();owner=fig.editor_properties('bounded/series/slice_1_1')
        fig.edit_property(owner['id'],'Series style/custom',True,expected_revision=fig.revision)
        fig.edit_property(owner['id'],'Series style/style/gap_degrees',5,expected_revision=fig.revision)
        fig.edit_property(owner['id'],'Detail shape/mode','Donut',expected_revision=fig.revision)
        after=fig.get_settings();assert after['radial']['split']['kind']=={'Donut':{'inner_radius':.5}}
        assert after['radial']['split']['children'][1]['style']['gap_degrees']==5
        assert after['radial']['split']['children'][0]==before['radial']['split']['children'][0]
        assert after['radial']['slices']==before['radial']['slices']
        fig.undo();fig.undo();fig.undo();assert fig.get_settings()==before


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
def test_range_links_and_line_offsets_edit_without_column_uploads(backend):
    with fg.Figure(backend=backend, dpi=72) as fig:
        ax = fig.axes[0]
        bars = ax.range_bars([0, 1], [0, 2], [1, 3], orientation='horizontal', id='tasks')
        links = ax.range_links(bars, [], id='dependencies')
        uploads = fig.info.get('column_uploads')
        edit(fig, links.id, 'Appearance/links', [{'from': 0, 'to': 1}])
        links.set(links=[{'from': 1, 'to': 0, 'exit_fraction': .5}], linewidth=3)
        style = fig.get_settings()['series'][-1]['render_type']['RangeLinks']
        assert style['links'] == [{'from': 1, 'to': 0, 'exit_fraction': .5}]
        assert style['width'] == links.get_linewidth() == 3
        assert fig.info.get('column_uploads') == uploads
        if backend == 'native':
            assert fig.to_png().startswith(b'\x89PNG')

    with fg.Figure(backend=backend, grid=[['left', 'right']]) as fig:
        ax = fig.subplots['right'].axes
        first, = ax.plot([0, 1], [0, 1], id='first')
        second, = ax.plot([0, 1], [0, 1], id='second')
        ax.set_line_offsets([first, second], y=5)
        owner = next(o for o in fig.editor_properties()
                     if any(v['path'].endswith('/subplots/0/config/line_offsets') for v in o['fields']))
        assert fig.get_settings()['config']['subplots'][0]['config']['line_offsets'] == {
            'series': ['first', 'second'], 'step_y': 5.0,
        }
        ax.fit()
        assert fig.get_settings()['config']['subplots'][0]['config']['left_y']['max'] >= 6
        if backend == 'native':
            assert fig.to_png().startswith(b'\x89PNG')
        fig.edit_property(owner['id'], 'Line offsets/settings', None)
        assert 'line_offsets' not in fig.get_settings()['config']['subplots'][0]['config']


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
def test_calendar_steps_and_labels_are_editable_in_the_typed_catalog(backend):
    with fg.Figure(backend=backend) as fig:
        fig.axes[0].plot([0, 86400], [1, 2])
        target = 'tick_labels_bottom'
        field = 'Layout and appearance/format'
        edit(fig, target, field, 'Timestamp')

        def change(key, value):
            return edit(fig, target, field + '/Timestamp/' + key, value)

        def timestamp():
            return fig.get_settings()['config']['bottom_x']['label_style']['format']['Timestamp']

        change('step/mode', 'Week')
        change('step/Week/start', 'Sunday')
        change('period_labels', True)
        change('label/mode', 'Relative')
        change('label/Relative/prefix', 'Week ')
        assert timestamp()['step'] == {'Week': {'start': 'Sunday'}}
        assert timestamp()['label']['Relative']['prefix'] == 'Week '
        assert timestamp()['period_labels'] is True
        change('label/mode', 'Custom')
        change('label/Custom/labels', ['First', 'Second'])
        change('label/Custom/labels', ['Edited'])
        assert timestamp()['label']['Custom']['labels'] == ['Edited']
        change('step/mode', 'None')
        assert timestamp().get('step') is None
        assert not timestamp().get('period_labels')
        assert timestamp().get('label', 'Auto') == 'Auto'


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
def test_range_link_validation_and_appearance_replay_preserve_destination_topology(backend):
    def setup(fig, links):
        ax = fig.axes[0]
        ax.range_bars([0, 1, 2], [0, 3, 5], [2, 4, 7], orientation='horizontal', id='tasks')
        return ax, ax.range_links('tasks', links, id='deps')

    def rows(fig):
        return fig.get_settings()['series'][-1]['render_type']['RangeLinks']['links']

    with fg.Figure(backend=backend, dpi=72) as source, fg.Figure(backend=backend, dpi=72) as destination:
        setup(source, [{'from': 0, 'to': 1, 'exit_fraction': .25}, (1, 0)])
        ax, links = setup(destination, [(1, 2), (0, 1)])
        before = destination.get_settings()
        with pytest.raises(ValueError, match='outside series tasks'):
            ax.range_links('tasks', [(0, 42)], id='invalid')
        with pytest.raises(ValueError, match='outside series tasks'):
            links.set(links=[(42, 0)])
        with pytest.raises(ValueError, match='outside series tasks'):
            edit(destination, 'deps', 'Appearance/links', [{'from': 0, 'to': 42}])
        assert destination.get_settings() == before
        exec(source.to_code(), {'fig': destination})
        assert rows(destination) == [{'from': 1, 'to': 2}, {'from': 0, 'to': 1, 'exit_fraction': .25}]
        old = source.get_settings()
        old_rows = old['series'][-1]['render_type']['RangeLinks']['links']
        old_rows[0].pop('exit_fraction')
        old_rows[0]['exit_offset'] = 24
        old_rows.append({'from': 99, 'to': 98, 'exit_offset': 24})
        destination.apply_settings(old, preserve_data=True)
        assert rows(destination)[0] == {'from': 1, 'to': 2}
        assert 0 < rows(destination)[1]['exit_fraction'] < 1


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
def test_anchored_inset_can_share_a_grid_and_follow_parent_edits(backend):
    with fg.Figure(backend=backend, figsize=(12, 7), grid=[['a', 'b']]) as fig:
        ax = fig.subplots['a'].axes
        ax.plot([0, 1], [0, 1])
        inset = ax.inset_axes([.35, .15, .55, .55], id='zoom')
        inset.plot([0, 1], [0, 1])
        inset.subplot.set_text_scale('fixed').set_inset_marker(linewidth=2)
        owner = 'panel/zoom'
        fig.edit_property(owner, 'Inset marker/window', [[.1, .8], [.2, .8]])
        fig.edit_property(owner, 'Inset marker/connectors', False)

        def model():
            return fig.get_settings()['config']['subplots'][-1]

        before = model()
        assert before['text_scale'] == 'Fixed'
        assert before['marker']['window'] == [[.1, .8], [.2, .8]]
        assert not before['marker']['connectors']
        left, bottom, width, height = ax.get_position().bounds
        ax.set_position([left + .015, bottom, width - .03, height])
        assert model()['anchor'] == before['anchor']
        assert model()['config']['chart_area'] != before['config']['chart_area']
        previously = model()['config']['chart_area']
        fig.set_layout([['a', 'b']], column_weights=[3, 2])
        assert model()['config']['chart_area'] != previously
        assert fig.subplots.placement == {'a': 'a', 'b': 'b'}
        current = model()
        moved_x = current["config"]["chart_area"]["x"] - 14
        fig.edit_property(owner, "Panel geometry/x", moved_x)
        assert model()["config"]["chart_area"]["x"] == moved_x
        assert model()["anchor"]["frame"] != current["anchor"]["frame"]
        if backend == 'native':
            assert fig.to_png().startswith(b'\x89PNG')


def test_native_nested_inset_marker_is_drawn_on_its_parent():
    import numpy as np

    with fg.Figure(backend='native', figsize=(12, 7), grid=[['left', 'right']]) as fig:
        for panel in ('left', 'right'):
            fig.subplots[panel].axes.plot([0, 1], [0, 1])
        right = fig.subplots['right'].axes
        inset = right.inset_axes([.4, .28, .52, .6], id='zoom')
        inset.plot([0, 1], [0, 1])
        inset.set_xlim(.05, .3)
        inset.set_ylim(.08, .4)
        inset.subplot.set_inset_marker(color='#ff00ff', linewidth=3)
        image = np.asarray(fig.render_rgba())
        ink = (image[:, :, 0] > 225) & (image[:, :, 1] < 35) & (image[:, :, 2] > 225)
        assert ink[:, image.shape[1] // 2:].sum() > 40
        assert not ink[:, :image.shape[1] // 2].any()


def test_native_rose_fits_optional_radius_labels_and_preserves_explicit_format():
    with fg.Figure(backend='native') as fig:
        ax = fig.axes[0]
        ax.rose(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
                [[.10, .02, .01, .02, .02, .01, .03, .09],
                 [.08, .01, .02, .03, .01, .02, .02, .07]], mode='stacked')
        ax.set_polar_options(zero=90, clockwise=True)
        ax.configure(left_y={'label_style': {'format': 'Percent'}})
        fig.fit()
        config = fig.get_settings()['config']
        assert config['left_y']['label_style']['format'] == 'Percent'
        assert {'radial_label_angle_degrees', 'radius_labels_skipped'} <= config['polar'].keys()
        ax.set_polar_options(zero=90, clockwise=True, label_angle=30, labels_skipped=1)
        fig.tight_layout()
        polar = fig.get_settings()['config']['polar']
        assert polar['radial_label_angle_degrees'] == 30
        assert polar['radius_labels_skipped'] == 1


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
def test_transition_stroke_and_wavelength_controls_start_inherited(backend):
    with fg.Figure(backend=backend) as fig:
        diagram = fig.axes[0].energy_levels(
            [{'id': 'g', 'column': 'S', 'energy': 0}, {'id': 'e', 'column': 'P', 'energy': 3}],
            transitions=[{'id': 't', 'lower': 'g', 'upper': 'e', 'wavelength': 530}],
            id='spectra',
        )
        transition = diagram.transition('t')
        transition.set_style(color='red', linewidth=3)
        assert transition.get()['color']['r'] == 1
        assert transition.get()['width_px'] == pytest.approx(3 * fig.dpi / 72)
        transition.reset_style()
        assert {'color', 'width_px'}.isdisjoint(transition.get())
        prefix = 'Appearance/transitions/0/width_px'
        edit(fig, 'spectra', prefix + '/enabled', True)
        width = transition.get()['width_px']
        assert width == fig.get_settings()['series'][0]['render_type']['EnergyLevels']['style']['transition']['width']
        edit(fig, 'spectra', prefix, 7.5)
        assert transition.get()['width_px'] == 7.5
        edit(fig, 'spectra', prefix + '/enabled', False)
        assert 'width_px' not in transition.get()
        diagram.set_wavelength_colors('angstrom')
        body = fig.get_settings()['series'][0]['render_type']['EnergyLevels']
        assert body['style']['transition']['color_by_wavelength']['unit'] == 'Angstrom'
        diagram.set_wavelength_colors(None)
        edit(fig, 'spectra', 'Appearance/style/transition/color_by_wavelength/enabled', True)
        edit(fig, 'spectra', 'Appearance/style/transition/color_by_wavelength/unit', 'Um')
        edit(fig, 'spectra', 'Appearance/transitions/0/color/enabled', True)
        assert transition.get()['color']['a'] == 1
        edit(fig, 'spectra', 'Appearance/transitions/0/color/enabled', False)
        assert 'color' not in transition.get()


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_wavelength_label_format_is_editable_and_keeps_transition_data(backend):
    levels = [{"id": "g", "column": "S", "energy": 0}, {"id": "e", "column": "P", "energy": 3}]
    transitions = [{"id": "t", "lower": "g", "upper": "e", "wavelength": 530.25}]
    with fg.Figure(backend=backend) as fig:
        artist = fig.axes[0].energy_levels(levels, transitions=transitions, id="spectra",
                                          wavelength_labels={"unit": "nm", "decimals": 1})

        def style():
            return fig.get_settings()["series"][0]["render_type"]["EnergyLevels"]["style"]

        assert style()["wavelength_labels"]["format"]["decimals"] == 1
        artist.set_wavelength_labels(fontsize=12, trim_zeros=True)
        assert style()["wavelength_labels"]["unit"] == "nm"
        assert style()["wavelength_labels"]["format"]["trim_zeros"]
        artist.set_style(wavelength_labels=False)
        base = fig.get_settings()
        edit(fig, "spectra", "Wavelength labels/enabled", True)
        edit(fig, "spectra", "Wavelength labels/unit", "nm")
        edit(fig, "spectra", "Wavelength labels/fixed", True)
        edit(fig, "spectra", "Wavelength labels/decimals", 3)
        assert style()["wavelength_labels"]["format"]["decimals"] == 3
        assert artist.transition("t").get()["wavelength"] == 530.25
        if backend == "native":
            with_labels = fig.to_png()
        for _ in range(4):
            fig.undo()
        assert fig.get_settings() == base
        if backend == "native":
            assert with_labels != fig.to_png()


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_timeline_progress_and_category_controls_are_atomic(backend):
    import numpy as np

    with fg.Figure(backend=backend) as fig:
        ax = fig.axes[0]
        bars = ax.range_bars([0, 1], [0, 2], [1, 4], labels=["A", "B"],
                            timeline=True, progress=np.array([.25, .75], dtype=np.float32), id="tasks")
        axis = fig.get_settings()["config"]["left_y"]
        assert axis["inverted"] and axis["category_bands"]["every"] == "Alternate"
        assert bars.data.progress.name == "tasks/progress"
        start = fig.get_settings()
        if backend == "native":
            with_progress = fig.to_png()
        else:
            assert fig._native.columns[bars.data.progress.name][0] == "float32"
        with pytest.raises(ValueError):
            bars.set(progress=[.2, .3], nonexistent_style=5)
        assert fig.get_settings() == start and "tasks/progress/1" not in fig.data.keys()
        with pytest.raises(ValueError, match="per bar"):
            bars.set_progress([.5])
        bars.set_progress([.75, .25], remaining_opacity=.5)
        assert bars.data.progress.name == "tasks/progress/1"
        fig.undo()
        assert fig.get_settings() == start
        fig.data.add("short-progress", [.5])
        if backend == "webgpu":
            fig._native.payload()
            fig._native.acknowledged()
        with pytest.raises(ValueError, match="per bar"):
            edit(fig, "tasks", "Progress/source", "short-progress")
        assert fig.get_settings() == start
        edit(fig, "tasks", "Progress/source", "")
        if backend == "native":
            assert with_progress != fig.to_png()
        edit(fig, "tasks", "Progress/source", "tasks/progress")
        edit(fig, "tasks", "Progress/remaining_opacity", .25)
        assert bars.data.progress.name == "tasks/progress"
        edit(fig, "axis_left", "Category window/enabled", True)
        edit(fig, "axis_left", "Category window/bounds", [-.5, .5])
        assert fig.get_settings()["config"]["left_y"]["category_window"] == [-.5, .5]
        ax.yaxis.set_category_window()
        assert "category_window" not in fig.get_settings()["config"]["left_y"]
        ax.yaxis.set_category_bands(None)
        edit(fig, "axis_left", "Category bands/enabled", True)
        assert fig.get_settings()["config"]["left_y"]["category_bands"]["every"] == "Alternate"


@pytest.mark.parametrize("backend", ["native", "webgpu"])
def test_waterfall_connector_and_panel_inset_action(backend):
    with fg.Figure(backend=backend, dpi=72) as fig:
        bars = fig.axes[0].waterfall(["A", "B", "C"], [2, 1, -1], id="steps",
                                      connector_color="red", connector_width=2)
        before = fig.get_settings()
        connector = before["series"][0]["render_type"]["RangeBars"]["connector"]
        assert connector["width"] == 2 and connector["color"]["r"] == 1
        bars.set_connector(False)
        assert "connector" not in fig.get_settings()["series"][0]["render_type"]["RangeBars"]
        edit(fig, "steps", "Connector/enabled", True)
        assert fig.get_settings()["series"][0]["render_type"]["RangeBars"]["connector"]["width"] == 1
        before = fig.get_settings()
        fig.edit_property("panel/main", "Inset/add", True)
        accepted = fig.get_settings()
        assert len(fig.subplots) == 2
        assert accepted["config"]["subplots"][0]["anchor"]["parent"] == "Parent"
        assert accepted["series"] == before["series"]
        fig.undo()
        assert fig.get_settings() == before
        fig.redo()
        assert fig.get_settings() == accepted


def test_radar_exposes_category_window_without_ineffective_bands():
    with fg.Figure(backend="webgpu") as fig:
        ax = fig.axes[0]
        ax.radar(["A", "B", "C"], [2, 3, 4])
        fields = {field["id"] for field in object_for(fig, "axis_bottom")["fields"]}
        assert "Category window/enabled" in fields
        assert "Category bands/enabled" not in fields
        with pytest.raises(ValueError, match="rectangular chart"):
            ax.xaxis.set_category_bands()


@pytest.mark.parametrize('backend', ['native', 'webgpu'])
@pytest.mark.parametrize('method', ['fit', 'tight_layout'])
def test_range_exits_migrate_fit_and_round_trip_after_source_transfer(backend, method):
    import json

    with fg.Figure(backend=backend, dpi=72) as fig:
        ax = fig.axes[0]
        ax.range_bars([0, 1, 2], [0, 3, 6], [2, 5, 8], orientation='horizontal', id='tasks')
        ax.range_links('tasks', [(0, 1), (1, 2)], id='deps')
        ax.set_xlim(0, 10)
        ax.set_ylim(-1, 3)
        if backend == 'webgpu':
            fig._native.payload()
            fig._native.acknowledged()
            assert fig.info['transfer_snapshot_bytes'] == 0
            assert fig.info['range_endpoint_bytes'] == 48

        def rows():
            return fig.get_settings()['series'][-1]['render_type']['RangeLinks']['links']

        old = fig.get_settings()
        old['series'][-1]['render_type']['RangeLinks']['links'][0]['exit_offset'] = 24
        plot_width = ax.get_position().bounds[2] * old['config']['chart_area']['width']
        expected = 24 / (plot_width * .2)
        fig.apply_settings(old)
        assert 'exit_offset' not in rows()[0]
        fraction = rows()[0]['exit_fraction']
        assert fraction == pytest.approx(expected, rel=0.01)
        assert 'exit_fraction' not in rows()[1]
        getattr(fig, method)()
        assert rows()[0]['exit_fraction'] == fraction
        assert 0 <= rows()[1]['exit_fraction'] <= 1
        saved = json.loads(json.dumps(fig.get_settings()))
        ax.set_xlim(-1, 9)
        fig.apply_settings(saved)
        assert rows() == saved['series'][-1]['render_type']['RangeLinks']['links']
