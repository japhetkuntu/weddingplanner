using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Ovutor.Client.Api.Interfaces;
using Ovutor.Client.Api.Models.Requests;

namespace Ovutor.Client.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/public/marketing")]
public class PublicMarketingController(IPublicMarketingService publicMarketingService) : ControllerBase
{
    // Content is edited live in the Admin Portal — never let a browser or proxy keep an old copy.
    [HttpGet("pages/{pageSlug}")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> GetPage(string pageSlug, CancellationToken ct)
    {
        var response = await publicMarketingService.GetPageAsync(pageSlug, ct);
        return StatusCode(response.Code, response);
    }

    [HttpPost("enquiries")]
    public async Task<IActionResult> SubmitEnquiry(SubmitEnquiryRequest request, CancellationToken ct)
    {
        var response = await publicMarketingService.SubmitEnquiryAsync(request, ct);
        return StatusCode(response.Code, response);
    }
}
