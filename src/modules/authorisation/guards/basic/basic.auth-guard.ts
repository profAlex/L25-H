import {CanActivate, ExecutionContext, Injectable, UnauthorizedException} from "@nestjs/common";
import {AuthGuard} from "@nestjs/passport";
import {Reflector} from "@nestjs/core";
import {IS_PUBLIC_KEY} from "../../decorators/public.decorator";
import { Request } from 'express';
import {DomainException} from "../../../../core/exceptions/domain-exceptions";
import {DomainExceptionCode} from "../../../../core/exceptions/domain-exception-codes"; // <--- ВОТ ОН, КЛЮЧЕВОЙ ИМПОРТ!

// Вся логика действий целиком:
// 1.Запрос пришёл -> NestJS вызвал canActivate.
// 2.Guard посмотрел через Reflector, не помечен ли маршрут/контроллер как IS_PUBLIC_KEY -> если да, пустил сразу.
// 3.Проверил, что заголовок начинается с 'Basic ' -> иначе 401 (DomainException).
// 4.Декодировал Base64 в login:password, разделил по : и сверил с admin / qwerty -> совпало — true, нет — 401.



// Можно вот так упрощено
// @Injectable()
// export class BasicAuthGuard extends AuthGuard('basic') {
//     handleRequest(err, userData, info) {
//         if (err || !userData) {
//             throw err || new UnauthorizedException({
//                 message: 'Wrong basic auth credentials',
//             });
//         }
//
//         return userData;
//     }
// }




// Или же такой код без стратегии из Passport
// Обычно связка @UseGuards(BasicAuthGuard) + @Public() нужна,
// когда BasicAuthGuard повешен на весь контроллер (или глобально) и нужно сделать «дырку» для одного-двух открытых эндпоинтов.
@Injectable()
// implements CanActivate — контракт интерфейса из @nestjs/common. Любой guard в NestJS обязан иметь метод canActivate(...)
export class BasicAuthGuard implements CanActivate {
    private readonly validUsername = 'admin';
    private readonly validPassword = 'qwerty';

    constructor(private reflector: Reflector) {}

    // canActivate(context: ExecutionContext) - вызывается NestJS перед обработкой запроса контроллером
    // ExecutionContext — обёртка над контекстом выполнения (HTTP, WebSockets, RPC)
    async canActivate(context: ExecutionContext): Promise<boolean> {

        // context.switchToHttp().getRequest<Request>() переключает контекст на HTTP и достаёт объект запроса
        const request = context.switchToHttp().getRequest<Request>();
        const authHeader = request.headers.authorization;

        //https://docs.nestjs.com/security/authentication#enable-authentication-globally
        // reflection
        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (isPublic) {
            return true;
        }

        if (!authHeader || !authHeader.startsWith('Basic ')) {
            throw new DomainException({
                code: DomainExceptionCode.Unauthorized,
                message: 'unauthorised',
            });
        }

        // В HTTP Basic Auth заголовок выглядит как Basic YWRtaW46cXdlcnR5
        // Проверяет, что заголовок Authorization вообще передан и начинается ровно со строки 'Basic ' (с пробелом после слова Basic).
        const base64Credentials = authHeader.split(' ')[1];
        const credentials = Buffer.from(base64Credentials, 'base64').toString(
            'utf-8',
        );
        const [username, password] = credentials.split(':');

        if (username === this.validUsername && password === this.validPassword) {
            return true;
        } else {
            throw new DomainException({
                code: DomainExceptionCode.Unauthorized,
                message: 'unauthorised',
            });
        }
    }
}