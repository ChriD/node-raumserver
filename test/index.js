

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
    showJSONResult({ "val" : "Waiting for response..."});
    setUrls();
    $.ajax({
                url: raumserverRequestData + _action,
                cache: false,
                async: false,
                success: function(res, status, xhr) 
                {
                    showJSONResult( res );
                },
                error: function(xhr, textStatus, errorThrown)
                {
                    showJSONResult({ "error" : errorThrown.message });
                }
            });    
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

    showJSONResult({ "val" : "Waiting for response..."});
    setUrls();
    $.ajax({
                url: raumserverRequestController + _action,
                cache: false,
                async: false,
                success: function(res, status, xhr) 
                {
                    showJSONResult( res );
                },
                error: function(xhr, textStatus, errorThrown)
                {
                    showJSONResult({ "error" : errorThrown.message });
                }
            });    
}


$( document ).ready(function() {
    // the request preview of the Spotify section follows every change of its fields, the host and the confirm box
    $(".spotify input, #ip, #confirm").on("input change", updateSpotifyPreview);
    updateSpotifyPreview();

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


function showJSONResult(_result)
{
    var node = new PrettyJSON.view.Node({
      el:$('#resultData'),
      data:_result
    });
    node.expandAll();
}