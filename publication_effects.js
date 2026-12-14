$('div.publication').hover(
    function(inEvent){
        var thisThumbnailPreHover=$(this).find('.project-thumbnail.pre-hover');
        if (thisThumbnailPreHover.length != 0) {
            var thisThumbnailPostHover=$(this).find('.project-thumbnail.post-hover');
            // Make sure the alternative exists
            if (thisThumbnailPostHover.length != 0) {
                $(thisThumbnailPostHover[0]).show();
                $(thisThumbnailPreHover[0]).stop().fadeOut(function(){$(thisThumbnailPreHover[0]).hide();});
            }
        }
    },
    function(outEvent){
        var thisThumbnailPreHover=$(this).find('.project-thumbnail.pre-hover');
        if (thisThumbnailPreHover.length != 0) {
            var thisThumbnailPostHover=$(this).find('.project-thumbnail.post-hover');
            // Make sure the alternative exists
            if (thisThumbnailPostHover.length != 0) {
                $(thisThumbnailPreHover[0]).stop().fadeIn(function(){$(thisThumbnailPostHover[0]).hide();});
            }
        }
    });

$('button.copy-btn').click(function(){
    var parent = $(this).parent();
    var modal = $(parent).parent();
    var bibTxt = $(modal).find('.bib-text');
    if (bibTxt.length != 0) {
        var bib = $(bibTxt[0]).text().trim();

        navigator.clipboard.writeText(bib);

        // Show success alert
        $(parent).prepend('<div class="alert alert-success" role="alert">Successfully copied to clipboard!</div>');
        var alert = $(parent).find('.alert');
        // Remove after 3s
        setTimeout(function() {
            alert.remove();
        }, 3000);
    }
});

// Navigation: close the collapsed menu after a tap, and highlight the section in view
(function () {
    var $nav = $('nav.navbar');
    var $links = $nav.find('a.nav-link');

    $links.click(function () {
        if ($('#navbarSupportedContent').hasClass('show')) {
            $nav.find('.navbar-toggler').click();
        }
    });

    var sections = $links.map(function () {
        var target = this.hash.length > 1 && document.getElementById(this.hash.slice(1));
        return target ? { item: this.parentNode, target: target } : null;
    }).get();
    var ticking = false;

    function highlight() {
        ticking = false;
        var line = $nav[0].offsetHeight + 40;
        var current = $links[0].parentNode; // "About" is the top of the page
        sections.forEach(function (section) {
            if (section.target.getBoundingClientRect().top <= line) {
                current = section.item;
            }
        });
        // The last section may be too short to reach the top of the window
        if (sections.length && window.scrollY > 0 &&
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
            current = sections[sections.length - 1].item;
        }
        $links.each(function () {
            var active = this.parentNode === current;
            $(this.parentNode).toggleClass('active', active);
            if (active) { this.setAttribute('aria-current', 'true'); } else { this.removeAttribute('aria-current'); }
        });
    }

    function schedule() {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(highlight);
        }
    }

    if ($links.length) {
        $(window).on('scroll resize load', schedule);
        highlight();
    }
})();

// Phones: open and close the rest of a story
$('.story-toggle').click(function () {
    var open = $('#' + this.getAttribute('aria-controls')).toggleClass('is-open').hasClass('is-open');
    $(this).attr('aria-expanded', open).text(open ? 'Show less' : 'Read more');
});
