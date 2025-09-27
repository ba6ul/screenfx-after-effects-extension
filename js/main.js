// Motion Helper Panel JavaScript
(function () {
    'use strict';

    let csInterface;
    let isSliderBeingDragged = false;
    let sliderTimeout = null;

    // Initialize the panel
    function init() {
        csInterface = new CSInterface();
        setupEventListeners();
        setInitialCompSize();
        updateStatus('Panel loaded successfully');
    }

    // Set up all event listeners
    function setupEventListeners() {
        // Zoom icon click (12-frame animation)
        document.getElementById('zoomIcon').addEventListener('click', applyZoomEffect);

        // Slider events for dynamic behavior
        document.getElementById('scaleSlider').addEventListener('input', handleSliderChange);
        document.getElementById('scaleSlider').addEventListener('mousedown', () => isSliderBeingDragged = true);
        document.getElementById('scaleSlider').addEventListener('mouseup', () => isSliderBeingDragged = false);
        document.getElementById('scaleSlider').addEventListener('dblclick', resetSliderTo100);

        // Input field events
        document.getElementById('scaleInput').addEventListener('input', handleInputChange);
        document.getElementById('scaleInput').addEventListener('change', handleInputChange);
    }

    // Handle slider changes (dynamic single keyframe)
    function handleSliderChange() {
        const slider = document.getElementById('scaleSlider');
        const input = document.getElementById('scaleInput');
        
        // Update input field to match slider
        input.value = slider.value;
        
        // Clear any existing timeout
        if (sliderTimeout) {
            clearTimeout(sliderTimeout);
        }
        
        // Create single keyframe after short delay to avoid too many calls
        sliderTimeout = setTimeout(() => {
            createSingleKeyframe(slider.value);
        }, 100);
    }

    // Handle input field changes
    function handleInputChange() {
        const input = document.getElementById('scaleInput');
        const slider = document.getElementById('scaleSlider');
        
        // Clamp value to slider range
        let value = parseInt(input.value);
        if (isNaN(value)) value = 100;
        if (value < 100) value = 100;
        if (value > 300) value = 300;
        
        // Update both input and slider
        input.value = value;
        slider.value = value;
        
        // Create single keyframe
        createSingleKeyframe(value);
    }

    // Reset slider to 100% on double click
    function resetSliderTo100() {
        const slider = document.getElementById('scaleSlider');
        const input = document.getElementById('scaleInput');
        
        slider.value = 100;
        input.value = 100;
        
        // Don't create keyframe, just reset the UI
    }

    // Create single keyframe at current time
    function createSingleKeyframe(scaleValue) {
        console.log('Creating single keyframe with scale:', scaleValue + '%');

        const script = `
            (function() {
                if (!app.project || !app.project.activeItem) {
                    return 'error:no_comp';
                }
                
                var comp = app.project.activeItem;
                if (!(comp instanceof CompItem)) {
                    return 'error:not_comp';
                }
                
                app.beginUndoGroup("Update Zoom Keyframe");
                
                try {
                    var adjustmentLayer = null;
                    var transform = null;
                    var createNewLayer = true;
                    
                    // Check if there's a selected layer with name "Zoom | Cont"
                    if (comp.selectedLayers && comp.selectedLayers.length > 0) {
                        var selectedLayer = comp.selectedLayers[0];
                        if (selectedLayer.name.toLowerCase() === "zoom | cont") {
                            adjustmentLayer = selectedLayer;
                            createNewLayer = false;
                            
                            // Check if Transform effect already exists
                            for (var i = 1; i <= adjustmentLayer.Effects.numProperties; i++) {
                                var effect = adjustmentLayer.Effects(i);
                                if (effect.matchName === "ADBE Geometry2") {
                                    transform = effect;
                                    break;
                                }
                            }
                        }
                    }
                    
                    // If no suitable layer found, create new one
                    if (createNewLayer) {
                        adjustmentLayer = comp.layers.addSolid([1, 1, 1], "Zoom | Cont", comp.width, comp.height, 1.0);
                        adjustmentLayer.adjustmentLayer = true;
                    }
                    
                    // Add Transform effect if it doesn't exist
                    if (!transform) {
                        transform = adjustmentLayer.Effects.addProperty("ADBE Geometry2");
                    }
                   
                    // Get transform properties
                    var anchor = transform.property("ADBE Geometry2-0001");   // Anchor Point
                    var position = transform.property("ADBE Geometry2-0002"); // Position  
                    var scale = transform.property("ADBE Geometry2-0003");    // Scale (Uniform)
                    
                    // If uniform scale doesn't exist, try individual scale
                    if (!scale) {
                        scale = transform.property("ADBE Geometry2-0004");    // Scale
                    }
                   
                    // Set anchor point to center of composition
                    var centerX = comp.width / 2;
                    var centerY = comp.height / 2;
                    anchor.setValue([centerX, centerY]);
                    
                    // Get current time
                    var currentTime = comp.time;
                    
                    // Create/update keyframe at current time
                    scale.setValueAtTime(currentTime, ${scaleValue});
                    position.setValueAtTime(currentTime, [centerX, centerY]);
                    
                    if (createNewLayer) {
                        return 'success:new_layer_single';
                    } else {
                        return 'success:existing_layer_single';
                    }
                } catch (error) {
                    return 'error:' + error.toString();
                } finally {
                    app.endUndoGroup();
                }
            })();
        `;

        csInterface.evalScript(script, function (result) {  
            if (result === 'error:no_comp') {
                updateStatus('Error: No active composition');
            } else if (result === 'error:not_comp') {
                updateStatus('Error: Please select a composition');
            } else if (result.startsWith('error:')) {
                updateStatus('Error creating keyframe: ' + result.substring(6));
            } else if (result === 'success:new_layer_single') {
                updateStatus('Keyframe created on new "Zoom | Cont" layer');
            } else if (result === 'success:existing_layer_single') {
                updateStatus('Keyframe updated on "Zoom | Cont" layer');
            } else {
                updateStatus('Keyframe created successfully');
            }
        });
    }

    // Apply 12-frame zoom effect (original functionality)
    function applyZoomEffect() {
        const scaleValue = document.getElementById('scaleSlider').value;

        console.log('Creating 12-frame zoom effect with scale:', scaleValue + '%');

        const script = `
            (function() {
                if (!app.project || !app.project.activeItem) {
                    return 'error:no_comp';
                }
                
                var comp = app.project.activeItem;
                if (!(comp instanceof CompItem)) {
                    return 'error:not_comp';
                }
                
                app.beginUndoGroup("Create 12-Frame Zoom Effect");
                
                try {
                    var adjustmentLayer = null;
                    var transform = null;
                    var createNewLayer = true;
                    var currentScale = 100; // Default starting scale
                    
                    // Check if there's a selected layer with name "Zoom | Cont"
                    if (comp.selectedLayers && comp.selectedLayers.length > 0) {
                        var selectedLayer = comp.selectedLayers[0];
                        if (selectedLayer.name.toLowerCase() === "zoom | cont") {
                            adjustmentLayer = selectedLayer;
                            createNewLayer = false;
                            
                            // Check if Transform effect already exists
                            for (var i = 1; i <= adjustmentLayer.Effects.numProperties; i++) {
                                var effect = adjustmentLayer.Effects(i);
                                if (effect.matchName === "ADBE Geometry2") {
                                    transform = effect;
                                    break;
                                }
                            }
                        }
                    }
                    
                    // If no suitable layer found, create new one
                    if (createNewLayer) {
                        adjustmentLayer = comp.layers.addSolid([1, 1, 1], "Zoom | Cont", comp.width, comp.height, 1.0);
                        adjustmentLayer.adjustmentLayer = true;
                    }
                    
                    // Add Transform effect if it doesn't exist
                    if (!transform) {
                        transform = adjustmentLayer.Effects.addProperty("ADBE Geometry2");
                    }
                   
                    // Get transform properties
                    var anchor = transform.property("ADBE Geometry2-0001");   // Anchor Point
                    var position = transform.property("ADBE Geometry2-0002"); // Position  
                    var scale = transform.property("ADBE Geometry2-0003");    // Scale (Uniform)
                    
                    // If uniform scale doesn't exist, try individual scale
                    if (!scale) {
                        scale = transform.property("ADBE Geometry2-0004");    // Scale
                    }
                   
                    // Set anchor point to center of composition
                    var centerX = comp.width / 2;
                    var centerY = comp.height / 2;
                    anchor.setValue([centerX, centerY]);
                    
                    // Get current time and calculate 12 frames forward
                    var currentTime = comp.time;
                    var frameRate = comp.frameRate;
                    var twelveFramesTime = currentTime + (12 / frameRate);
                    
                    // Get current scale value if it exists at current time
                    try {
                        currentScale = scale.valueAtTime(currentTime, false);
                        if (Array.isArray(currentScale)) {
                            currentScale = currentScale[0]; // For non-uniform scale, take X value
                        }
                    } catch (e) {
                        currentScale = 100; // Default if no keyframe exists
                    }
                    
                    // Create first keyframe at current time (current scale, center position)
                    scale.setValueAtTime(currentTime, currentScale);
                    position.setValueAtTime(currentTime, [centerX, centerY]);
                    
                    // Create second keyframe at +12 frames (user-defined scale, same position)
                    scale.setValueAtTime(twelveFramesTime, ${scaleValue});
                    position.setValueAtTime(twelveFramesTime, [centerX, centerY]);
                    
                    // Move playhead to the 12-frame position
                    comp.time = twelveFramesTime;
                    
                    if (createNewLayer) {
                        return 'success:new_layer_12frame';
                    } else {
                        return 'success:existing_layer_12frame';
                    }
                } catch (error) {
                    return 'error:' + error.toString();
                } finally {
                    app.endUndoGroup();
                }
            })();
        `;

        csInterface.evalScript(script, function (result) {  
            if (result === 'error:no_comp') {
                updateStatus('Error: No active composition');
            } else if (result === 'error:not_comp') {
                updateStatus('Error: Please select a composition');
            } else if (result.startsWith('error:')) {
                updateStatus('Error creating zoom effect: ' + result.substring(6));
            } else if (result === 'success:new_layer_12frame') {
                updateStatus('12-frame zoom animation created on new layer');
            } else if (result === 'success:existing_layer_12frame') {
                updateStatus('12-frame zoom animation applied to existing layer');
            } else {
                updateStatus('12-frame zoom effect created successfully');
            }
        });
    }

    // Set initial composition size for zoom defaults
    function setInitialCompSize() {
        console.log('Setting initial composition size...');
        // Initialize both slider and input values
        const slider = document.getElementById('scaleSlider');
        const input = document.getElementById('scaleInput');
        input.value = slider.value;
    }

    // Update status bar
    function updateStatus(message) {
        document.getElementById('statusBar').textContent = message;
        console.log('Motion Helper: ' + message);
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();