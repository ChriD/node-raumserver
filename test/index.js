

// http://10.0.0.4:8080/raumserver/data/getZoneConfig
var raumserverHost = "http://10.0.0.4:8080";
var raumserverRequestData = "";
var raumserverRequestController = "";


$( document ).ready(function() {
    // the host is kept in the local storage of the browser, so a changed host survives a page reload.
    // Without a stored host the default above is used
    $("#ip").val(loadStoredHost() || raumserverHost);
    $("#ip").on("input change", function() {
        storeHost($("#ip").val().trim());
    });
    setUrls();
});


function loadStoredHost()
{
    try
    {
        return window.localStorage.getItem("raumserverHost");
    }
    catch(_exception)
    {
        // some browsers do not allow the local storage for pages opened from a file
        return null;
    }
}


function storeHost(_host)
{
    try
    {
        if(_host)
            window.localStorage.setItem("raumserverHost", _host);
        else
            window.localStorage.removeItem("raumserverHost");
    }
    catch(_exception)
    {
    }
}


function setUrls()
{
    raumserverHost = $("#ip").val();
    raumserverRequestData = raumserverHost + "/raumserver/data/";
    raumserverRequestController = raumserverHost + "/raumserver/controller/";
}


function encodeString(_string)
{
    return encodeURIComponent(_string)/*.replace(/\-/g, "%2D")*/.replace(/\_/g, "%5F").replace(/\./g, "%2E").replace(/\!/g, "%21").replace(/\~/g, "%7E").replace(/\*/g, "%2A").replace(/\'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29");
}


function doGetAction(_action)
{
    var result = null;
    showJSONResult({ "val" : "Waiting for response..."});
    setUrls();
    $.ajax({
                url: raumserverRequestData + _action,
                cache: false,
                async: false,
                success: function(res, status, xhr)
                {
                    result = res;
                    showJSONResult( res );
                },
                error: function(xhr, textStatus, errorThrown)
                {
                    showJSONResult({ "error" : errorThrown.message });
                }
            });
    // the request is synchronous, so the response is known here (null if the request failed)
    return result;
}

function doAction(_action)
{
    if($("#confirm").is(':checked'))
    {
        if(_action.indexOf("?") > 0)
            _action += "&confirm=1"
        else
            _action += "?confirm=1"
    }

    var result = null;
    showJSONResult({ "val" : "Waiting for response..."});
    setUrls();
    $.ajax({
                url: raumserverRequestController + _action,
                cache: false,
                async: false,
                success: function(res, status, xhr)
                {
                    result = res;
                    showJSONResult( res );
                },
                error: function(xhr, textStatus, errorThrown)
                {
                    showJSONResult({ "error" : errorThrown.message });
                }
            });
    // the request is synchronous, so the response is known here (null if the request failed)
    return result;
}


$( document ).ready(function() {
    // the request preview of the Spotify section follows every change of its fields, the host and the confirm box
    $(".spotify input, #ip, #confirm").on("input change", updateSpotifyPreview);
    updateSpotifyPreview();

    // the same for the equalizer and the balance section, here the values next to the sliders follow too
    $(".equalizer input, #ip, #confirm").on("input change", updateEqualizerPreview);
    $(".balance input, #ip, #confirm").on("input change", updateBalancePreview);
    updateEqualizerPreview();
    updateBalancePreview();

    // the sections (details elements) are collapsed by default. Whether a section is open is kept in the local
    // storage of the browser, so an opened section stays open over a page reload
    $("details.section").each(function() {
        var details = this;
        var key = "sectionOpen." + details.id;
        try
        {
            details.open = window.localStorage.getItem(key) === "1";
        }
        catch(_exception)
        {
            // some browsers do not allow the local storage for pages opened from a file
        }
        $(details).on("toggle", function() {
            try
            {
                if(details.open)
                    window.localStorage.setItem(key, "1");
                else
                    window.localStorage.removeItem(key);
            }
            catch(_exception)
            {
            }
        });
    });

    // help circles: a click (or Enter / Space) opens the tooltip, a click anywhere else or Escape closes it
    $(".help").on("click", function(_event) {
        // a click on the link in the tooltip has to open the link and must not toggle the tooltip
        if($(_event.target).closest("a").length)
            return;
        // the help circle is inside a label, which would otherwise focus the input
        _event.preventDefault();
        _event.stopPropagation();
        var wasOpen = $(this).hasClass("open");
        $(".help").removeClass("open");
        if(!wasOpen)
            $(this).addClass("open");
    });
    $(".help").on("keydown", function(_event) {
        if(_event.key === "Enter" || _event.key === " ")
        {
            _event.preventDefault();
            $(this).trigger("click");
        }
    });
    $(document).on("click", function(_event) {
        if(!$(_event.target).closest(".help").length)
            $(".help").removeClass("open");
    });
    $(document).on("keydown", function(_event) {
        if(_event.key === "Escape")
            $(".help").removeClass("open");
    });
});


/**
 * the bar between the requests and the response column can be dragged (or moved with the arrow keys) to change the
 * width of the response column. The width is stored in percent of the page in the local storage of the browser.
 * A double-click resets it to the default
 */
var RESULTS_WIDTH_DEFAULT = 40;
var RESULTS_WIDTH_MIN = 15;
var RESULTS_WIDTH_MAX = 80;

$( document ).ready(function() {
    var layout = $(".layout");
    var splitter = $(".splitter");
    var results = $(".results");

    function setResultsWidth(_percent, _store)
    {
        var percent = Math.min(RESULTS_WIDTH_MAX, Math.max(RESULTS_WIDTH_MIN, _percent));
        results.css("flex-basis", percent.toFixed(1) + "%");
        if(_store)
        {
            try { window.localStorage.setItem("resultsWidth", percent.toFixed(1)); } catch(_exception) {}
        }
        return percent;
    }

    function getResultsWidth()
    {
        return results.outerWidth() / layout.width() * 100;
    }

    var storedWidth = null;
    try { storedWidth = parseFloat(window.localStorage.getItem("resultsWidth")); } catch(_exception) {}
    setResultsWidth(isNaN(storedWidth) || storedWidth === null ? RESULTS_WIDTH_DEFAULT : storedWidth, false);

    // jQuery does not copy all properties of pointer events, so the original event is used
    splitter.on("pointerdown", function(_event) {
        if(_event.originalEvent.button !== 0)
            return;
        _event.preventDefault();
        this.setPointerCapture(_event.originalEvent.pointerId);
        splitter.addClass("dragging");
        layout.addClass("dragging");
    });
    splitter.on("pointermove", function(_event) {
        if(!splitter.hasClass("dragging"))
            return;
        // the response column reaches from the mouse to the right edge of the layout
        var layoutRight = layout.offset().left + layout.width();
        setResultsWidth((layoutRight - _event.originalEvent.clientX - splitter.outerWidth() / 2) / layout.width() * 100, false);
    });
    splitter.on("pointerup pointercancel", function(_event) {
        if(!splitter.hasClass("dragging"))
            return;
        splitter.removeClass("dragging");
        layout.removeClass("dragging");
        setResultsWidth(getResultsWidth(), true);
    });
    splitter.on("dblclick", function() {
        setResultsWidth(RESULTS_WIDTH_DEFAULT, true);
    });
    splitter.on("keydown", function(_event) {
        if(_event.key === "ArrowLeft" || _event.key === "ArrowRight")
        {
            _event.preventDefault();
            setResultsWidth(getResultsWidth() + (_event.key === "ArrowLeft" ? 2 : -2), true);
        }
    });
});


/**
 * creates the 'loadSpotify' action from the values of the Spotify section. Empty optional fields are left out
 */
function createSpotifyAction()
{
    var action = "loadSpotify?id=" + encodeURIComponent($("#spotifyRoom").val().trim()) +
                 "&value=" + encodeURIComponent($("#spotifyValue").val().trim());

    var optional = { "trackUri" : "#spotifyTrackUri", "position" : "#spotifyPosition" };
    for (var key in optional)
    {
        var value = $(optional[key]).val().trim();
        if(value !== "")
            action += "&" + key + "=" + encodeURIComponent(value);
    }
    return action;
}


/**
 * shows the full url which 'Load Spotify' will call (doAction adds 'confirm=1' if the confirm box is checked)
 */
function updateSpotifyPreview()
{
    var url = $("#ip").val() + "/raumserver/controller/" + createSpotifyAction();
    if($("#confirm").is(':checked'))
        url += "&confirm=1";
    $("#spotifyRequest").text(url);
}


/**
 * calls 'loadSpotify' with the values of the Spotify section
 */
function loadSpotify()
{
    doAction(createSpotifyAction());
}


/**
 * reads the renderer state of the room in the Spotify section and puts the Spotify track which is playing into the
 * 'Start track' field (it is in the 'res' element of 'CurrentTrackMetaData')
 */
function useCurrentSpotifyTrack()
{
    setUrls();
    $.ajax({
                url: raumserverRequestData + "getRendererState?id=" + encodeURIComponent($("#spotifyRoom").val().trim()),
                cache: false,
                async: false,
                success: function(res, status, xhr)
                {
                    var data = Array.isArray(res.data) ? res.data[0] : res.data;
                    var metaData = (data && data.CurrentTrackMetaData) ? data.CurrentTrackMetaData : "";
                    var match = metaData.match(/spotify:track:[A-Za-z0-9]+/);
                    if(match)
                    {
                        $("#spotifyTrackUri").val(match[0]);
                        updateSpotifyPreview();
                        showJSONResult({ "startTrack" : match[0], "title" : (data.mediaItem ? data.mediaItem.title : null) });
                    }
                    else
                    {
                        showJSONResult({ "error" : "The room does not play a Spotify track", "response" : res });
                    }
                },
                error: function(xhr, textStatus, errorThrown)
                {
                    showJSONResult({ "error" : errorThrown.message });
                }
            });
}


/**
 * the equalizer requests use steps from -10 to 10 (as in the Raumfeld app). A step is 153.6 in the raw values of the
 * speaker (-1536 to 1536), probably 0.6 dB. The sliders are in the same order as in the Raumfeld app
 */
var EQ_STEP_VALUE = 153.6;
var EQ_STEP_DB = 0.6;
var EQ_SLIDERS = { "high" : "#eqHigh", "mid" : "#eqMid", "low" : "#eqLow" };


/**
 * creates the 'setEqualizer' action from the sliders of the equalizer section (always with all three values)
 */
function createEqualizerAction()
{
    var action = "setEqualizer?id=" + encodeURIComponent($("#eqRoom").val().trim());
    for (var key in EQ_SLIDERS)
        action += "&" + key + "=" + parseInt($(EQ_SLIDERS[key]).val());
    return action;
}


/**
 * shows the step, the dB value and the raw value next to each slider and the full url which 'Set' will call
 */
function updateEqualizerPreview()
{
    for (var key in EQ_SLIDERS)
    {
        var step = parseInt($(EQ_SLIDERS[key]).val());
        var sign = step > 0 ? "+" : "";
        var db = (step * EQ_STEP_DB).toFixed(1);
        $(EQ_SLIDERS[key] + "Value").text(sign + step + " (" + sign + db + " dB, raw " + Math.round(step * EQ_STEP_VALUE) + ")");
    }

    var url = $("#ip").val() + "/raumserver/controller/" + createEqualizerAction();
    if($("#confirm").is(':checked'))
        url += "&confirm=1";
    $("#eqRequest").text(url);
}


/**
 * the balance requests use a percentage from -100 to 100, the speaker uses raw values from -3072 to 3072
 */
var BALANCE_MAX_RAW = 3072;


/**
 * creates the 'setBalance' action from the slider of the balance section
 */
function createBalanceAction()
{
    return "setBalance?id=" + encodeURIComponent($("#balanceRoom").val().trim()) + "&value=" + parseInt($("#balance").val());
}


/**
 * shows the percentage and the raw value next to the balance slider and the full url which 'Set' will call
 */
function updateBalancePreview()
{
    var percent = parseInt($("#balance").val());
    $("#balanceValue").text((percent > 0 ? "+" : "") + percent + " % (raw " + Math.round(percent * BALANCE_MAX_RAW / 100) + ")");

    var url = $("#ip").val() + "/raumserver/controller/" + createBalanceAction();
    if($("#confirm").is(':checked'))
        url += "&confirm=1";
    $("#balanceRequest").text(url);
}


/**
 * reads the equalizer of the room in the equalizer section and moves the sliders to its values
 */
function readEqualizer()
{
    var res = doGetAction("getEqualizer?id=" + encodeURIComponent($("#eqRoom").val().trim()));
    if(res && !res.error && res.data)
    {
        for (var key in EQ_SLIDERS)
            $(EQ_SLIDERS[key]).val(res.data[key]);
        updateEqualizerPreview();
    }
}


/**
 * sends the values of the equalizer sliders. The speaker returns the new values only after a short moment, so they are
 * read back a little later. That way the sliders and the response show what the speaker really uses. If the request
 * failed, its error stays in the response
 */
function setEqualizer()
{
    var res = doAction(createEqualizerAction());
    if(res && !res.error)
        setTimeout(readEqualizer, 700);
}


/**
 * moves all equalizer sliders to 0 (neutral) and sends them
 */
function setEqualizerFlat()
{
    for (var key in EQ_SLIDERS)
        $(EQ_SLIDERS[key]).val(0);
    updateEqualizerPreview();
    setEqualizer();
}


/**
 * reads the balance of the room in the balance section and moves the slider to its value
 */
function readBalance()
{
    var res = doGetAction("getBalance?id=" + encodeURIComponent($("#balanceRoom").val().trim()));
    if(res && !res.error && res.data)
    {
        $("#balance").val(res.data.value);
        updateBalancePreview();
    }
}


/**
 * sends the value of the balance slider and reads it back a little later (the same as setEqualizer)
 */
function setBalance()
{
    var res = doAction(createBalanceAction());
    if(res && !res.error)
        setTimeout(readBalance, 700);
}


/**
 * moves the balance slider to 0 (center) and sends it
 */
function setBalanceCenter()
{
    $("#balance").val(0);
    updateBalancePreview();
    setBalance();
}


function showJSONResult(_result)
{
    var node = new PrettyJSON.view.Node({
      el:$('#resultData'),
      data:_result
    });
    node.expandAll();
}