'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');

/**
 * plays a Spotify album, playlist, track, ... on a zone (see #83, #68)
 *
 * The Raumfeld host plays Spotify content when it gets a 'spotify-preset' uri (the same kind of uri a station button
 * stores for Spotify) together with matching DIDL metadata. This only works if Spotify is set to multi room mode and
 * the Raumfeld system has been played to from the Spotify app at least once (otherwise the zone hangs in TRANSITIONING)
 */
module.exports = class Request_LoadSpotify extends RequestMediaRenderer
{
    constructor()
    {
        super();
    }


    isAllowedForRoomRenderer()
    {
        return false;
    }


    /**
     * converts a Spotify link (https://open.spotify.com/album/<id>?si=...) to a Spotify uri (spotify:album:<id>)
     * Spotify uris are returned unchanged
     * @param {String} the Spotify uri or link
     * @return {String} the Spotify uri or "" if the value is neither a Spotify uri nor a Spotify link
     */
    toSpotifyUri(_value)
    {
        var value = (_value || "").trim();
        if(/^spotify:\S+$/i.test(value))
            return value;

        var match = value.match(/^https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?([a-z]+)\/([A-Za-z0-9]+)/i);
        if(match)
            return "spotify:" + match[1].toLowerCase() + ":" + match[2];

        return "";
    }


    escapeXml(_value)
    {
        return String(_value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }


    /**
     * creates the DIDL metadata for a Spotify preset uri. Without metadata the host does not start playback.
     * The Spotify uri is used as title: the host replaces the metadata with the Spotify track information as soon as
     * playback starts, so the title is not visible anywhere
     */
    createPresetMetadata(_spotifyUri, _presetUri)
    {
        var title = _spotifyUri;
        var presetMetadata = JSON.stringify({ "spotify-uri" : _spotifyUri, "title" : title });
        return  '<DIDL-Lite xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/" xmlns:raumfeld="urn:schemas-raumfeld-com:meta-data/raumfeld" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" xmlns:dc="http://purl.org/dc/elements/1.1/">' +
                '<item id="0/Spotify/Preset" parentID="0/Spotify" restricted="1">' +
                '<upnp:class>object.container.playlistContainer.spotify</upnp:class>' +
                '<dc:title>' + this.escapeXml(title) + '</dc:title>' +
                '<raumfeld:spotifyPresetMetadata>' + this.escapeXml(presetMetadata) + '</raumfeld:spotifyPresetMetadata>' +
                '<res protocolInfo="spotify-preset:*:application/spotify-preset:*">' + this.escapeXml(_presetUri) + '</res>' +
                '</item></DIDL-Lite>';
    }


    runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        var value = this.getQueryValue("value", "");
        var spotifyUri = this.toSpotifyUri(value);

        if(!spotifyUri)
        {
            this.logError("'value' parameter has to be a Spotify uri (e.g. spotify:album:<id>) or a Spotify link");
            _reject(new Error("'value' parameter has to be a Spotify uri (e.g. spotify:album:<id>) or a Spotify link"));
            return;
        }

        // optional start track (e.g. a track of the playlist) and start position within that track.
        // Without a start track the host starts with the first track of the album or playlist
        var trackValue = this.getQueryValue("trackUri", "");
        var trackUri = this.toSpotifyUri(trackValue);
        if(trackValue && !/^spotify:track:/i.test(trackUri))
        {
            this.logError("'trackUri' parameter has to be a Spotify track uri (e.g. spotify:track:<id>) or a Spotify track link");
            _reject(new Error("'trackUri' parameter has to be a Spotify track uri (e.g. spotify:track:<id>) or a Spotify track link"));
            return;
        }

        var positionValue = this.getQueryValue("position", "");
        var position = parseFloat(positionValue);
        if(positionValue !== "" && (isNaN(position) || position < 0))
        {
            this.logError("'position' parameter has to be a number of seconds");
            _reject(new Error("'position' parameter has to be a number of seconds"));
            return;
        }

        var presetUri = "spotify-preset://v3?context_uri=" + encodeURIComponent(spotifyUri);
        if(trackUri)
            presetUri += "&track_uri=" + encodeURIComponent(trackUri);
        if(positionValue !== "")
            presetUri += "&pos=" + Math.round(position * 1000).toString();
        var metadata = this.createPresetMetadata(spotifyUri, presetUri);

        _mediaRendererVirtual.setAvTransportUri(presetUri, metadata, this.waitTillConfirmed()).then(function(_data){
                _resolve(_data);
            }).catch(function(_data){
                _reject(_data);
            });
    }
}
